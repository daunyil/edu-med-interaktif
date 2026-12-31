import {
  AlertTriangle,
  Copy,
  Download,
  FileSpreadsheet,
  FileUp,
  Info,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {mainkanSuara} from '../audio/sfx';
import {
  ambilOpsiFilterGaleri,
  buatSalinanDek,
  eksporDekKeJsonV1,
  filterDekGaleri,
  harusTampilkanFilterAdaptif,
  perbaruiMetadataDek,
  ringkasDekUntukGaleri,
  validasiImporDekJsonV1,
  type PatchMetadataDek,
} from '../data/deckStore';
import {
  buatTemplateExcel,
  parseExcelPertemuan,
} from '../data/excelPertemuan';
import {
  SARAN_MAPEL,
  type GalatValidasiPertemuan,
} from '../data/pertemuanValidation';
import type {Pertemuan} from '../data/types';
import {Dialog} from './Dialog';

export type ModeTayangDek = 'pembelajaran' | 'arena';

interface HalamanGaleriProps {
  daftarDek: Pertemuan[];
  peringatanStorage: string | null;
  onMulaiDek: (dek: Pertemuan, mode: ModeTayangDek) => void;
  onBuatDekBaru: () => void;
  onEditDek: (dek: Pertemuan) => void;
  onDuplikatDek: (id: string) => Promise<void>;
  onHapusDek: (id: string) => Promise<void>;
  onUbahMetadataDek: (
    id: string,
    patch: PatchMetadataDek,
  ) => Promise<{ok: boolean; pesan?: string}>;
  onSimpanDekImpor: (dek: Pertemuan) => Promise<void>;
  onPulihkanDekBawaan: () => Promise<void>;
  onBukaUjiPid: () => void;
}

interface StateFormMetadata {
  judul: string;
  mapel: string;
  kelas: 7 | 8 | 9;
  semester: 1 | 2;
  bab: string;
  pertemuan: string;
  tp: string;
}

function buatSlugBerkas(judul: string): string {
  const bersih = judul
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return bersih || 'dek-pembelajaran';
}

function unduhBerkasJson(namaFile: string, isi: string): void {
  const blob = new Blob([isi], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function unduhBerkasExcel(namaFile: string, bytes: Uint8Array): void {
  const salinan = new Uint8Array(bytes.byteLength);
  salinan.set(bytes);
  const blob = new Blob([salinan.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function HalamanGaleri({
  daftarDek,
  peringatanStorage,
  onMulaiDek,
  onBuatDekBaru,
  onEditDek,
  onDuplikatDek,
  onHapusDek,
  onUbahMetadataDek,
  onSimpanDekImpor,
  onPulihkanDekBawaan,
  onBukaUjiPid,
}: HalamanGaleriProps) {
  const [cari, setCari] = useState('');
  const [filterMapel, setFilterMapel] = useState('');
  const [filterKelas, setFilterKelas] = useState<'' | '7' | '8' | '9'>('');
  const [menuTerbukaId, setMenuTerbukaId] = useState<string | null>(null);
  const [pesanStatus, setPesanStatus] = useState<string | null>(null);

  // Modal Info & Ubah Dek
  const [dekInfoAktif, setDekInfoAktif] = useState<Pertemuan | null>(null);
  const [formMeta, setFormMeta] = useState<StateFormMetadata | null>(null);
  const [galatMeta, setGalatMeta] = useState<string | null>(null);

  // Modal Konfirmasi Hapus
  const [dekKonfirmasiHapus, setDekKonfirmasiHapus] =
    useState<Pertemuan | null>(null);

  // Modal Impor Terpadu (JSON v1 & Excel .xlsx)
  const [dialogImporBuka, setDialogImporBuka] = useState(false);
  const [tabImpor, setTabImpor] = useState<'json' | 'excel'>('json');
  const [galatImpor, setGalatImpor] = useState<GalatValidasiPertemuan[]>([]);
  const [kandidatBentrok, setKandidatBentrok] = useState<Pertemuan | null>(
    null,
  );
  const inputFileRef = useRef<HTMLInputElement | null>(null);
  const inputExcelRef = useRef<HTMLInputElement | null>(null);

  const tampilkanFilter = useMemo(
    () => harusTampilkanFilterAdaptif(daftarDek),
    [daftarDek],
  );
  const opsiFilter = useMemo(
    () => ambilOpsiFilterGaleri(daftarDek),
    [daftarDek],
  );

  // Reset filter bila daftar dek menyusut hingga filter adaptif tersembunyi
  useEffect(() => {
    if (!tampilkanFilter && (filterMapel !== '' || filterKelas !== '')) {
      setFilterMapel('');
      setFilterKelas('');
    }
  }, [tampilkanFilter, filterMapel, filterKelas]);

  // Tutup popover ⋯ saat klik di luar atau menekan Escape
  useEffect(() => {
    if (!menuTerbukaId) {
      return;
    }
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-card-menu-root]')) {
        setMenuTerbukaId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuTerbukaId(null);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuTerbukaId]);

  const daftarTampil = useMemo(
    () =>
      filterDekGaleri(daftarDek, {
        cari,
        mapel: tampilkanFilter ? filterMapel : '',
        kelas: tampilkanFilter ? filterKelas : '',
      }),
    [daftarDek, cari, tampilkanFilter, filterMapel, filterKelas],
  );

  const bukaModalInfo = (dek: Pertemuan) => {
    setMenuTerbukaId(null);
    setGalatMeta(null);
    setDekInfoAktif(dek);
    setFormMeta({
      judul: dek.judul,
      mapel: dek.mapel,
      kelas: dek.kelas,
      semester: dek.semester,
      bab: String(dek.bab),
      pertemuan: String(dek.pertemuan),
      tp: dek.tp,
    });
  };

  const handleSimpanMetadata = async (e: FormEvent) => {
    e.preventDefault();
    if (!dekInfoAktif || !formMeta) {
      return;
    }
    const babNum = Number.parseInt(formMeta.bab, 10);
    const pertemuanNum = Number.parseInt(formMeta.pertemuan, 10);
    const patch: PatchMetadataDek = {
      judul: formMeta.judul,
      mapel: formMeta.mapel,
      kelas: formMeta.kelas,
      semester: formMeta.semester,
      bab: Number.isFinite(babNum) ? babNum : 0,
      pertemuan: Number.isFinite(pertemuanNum) ? pertemuanNum : 0,
      tp: formMeta.tp,
    };

    const cekLokal = perbaruiMetadataDek(dekInfoAktif, patch);
    if (!cekLokal.ok) {
      const pertama = cekLokal.galat[0];
      setGalatMeta(
        pertama
          ? `${pertama.pesan} ${pertama.saran}`
          : 'Lengkapi seluruh kolom metadata dek.',
      );
      return;
    }

    const hasil = await onUbahMetadataDek(dekInfoAktif.id, patch);
    if (!hasil.ok) {
      setGalatMeta(hasil.pesan ?? 'Gagal menyimpan perubahan metadata.');
      return;
    }

    mainkanSuara('benar');
    setDekInfoAktif(null);
    setFormMeta(null);
    setPesanStatus(`Informasi dek "${patch.judul.trim()}" berhasil diperbarui.`);
  };

  const handleEksporDek = (dek: Pertemuan) => {
    setMenuTerbukaId(null);
    mainkanSuara('klik');
    const json = eksporDekKeJsonV1(dek);
    unduhBerkasJson(`${buatSlugBerkas(dek.judul)}.json`, json);
    setPesanStatus(`Dek "${dek.judul}" diekspor ke berkas JSON (versi 1).`);
  };

  const handleDuplikat = async (dek: Pertemuan) => {
    setMenuTerbukaId(null);
    mainkanSuara('klik');
    await onDuplikatDek(dek.id);
    setPesanStatus(`Salinan dek "${dek.judul} (Salinan)" ditambahkan.`);
  };

  const handleKonfirmasiHapus = async () => {
    if (!dekKonfirmasiHapus) {
      return;
    }
    const judul = dekKonfirmasiHapus.judul;
    const id = dekKonfirmasiHapus.id;
    setDekKonfirmasiHapus(null);
    mainkanSuara('klik');
    await onHapusDek(id);
    setPesanStatus(`Dek "${judul}" dihapus dari Galeri.`);
  };

  const bukaDialogImpor = (tab: 'json' | 'excel' = 'json') => {
    mainkanSuara('klik');
    setTabImpor(tab);
    setGalatImpor([]);
    setKandidatBentrok(null);
    setDialogImporBuka(true);
  };

  const handlePilihBerkasExcel = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }

    setGalatImpor([]);
    setKandidatBentrok(null);

    try {
      const buffer = await file.arrayBuffer();
      const hasil = parseExcelPertemuan(buffer);
      if (!hasil.ok) {
        mainkanSuara('salah');
        setGalatImpor(
          hasil.galat.map((g) => ({
            lokasi: `Sheet ${g.sheet} · Baris ${g.baris}`,
            pesan: g.pesan,
            saran: g.saran,
          })),
        );
        return;
      }

      await onSimpanDekImpor(hasil.pertemuan);
      mainkanSuara('benar');
      setDialogImporBuka(false);
      setPesanStatus(
        `Dek Excel "${hasil.pertemuan.judul}" (${hasil.pertemuan.slide.length} slide) berhasil diimpor ke Galeri.`,
      );
    } catch (err) {
      mainkanSuara('salah');
      const detail = err instanceof Error ? err.message : String(err);
      setGalatImpor([
        {
          lokasi: 'Membaca Berkas Excel',
          pesan: `Berkas tidak dapat dibaca (${detail}).`,
          saran: 'Pilih berkas .xlsx yang sesuai Template Excel Galeri Media PID.',
        },
      ]);
    }
  };

  const handleUnduhTemplateExcel = () => {
    mainkanSuara('klik');
    const bytes = buatTemplateExcel();
    unduhBerkasExcel('template-dek-galeri-pid.xlsx', bytes);
    setPesanStatus('Template Excel (.xlsx) berhasil diunduh ke perangkat Anda.');
  };

  const handlePilihBerkasJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }

    setGalatImpor([]);
    setKandidatBentrok(null);

    try {
      const teks = await file.text();
      const daftarIdAda = daftarDek.map((d) => d.id);
      const hasil = validasiImporDekJsonV1(teks, daftarIdAda);
      if (!hasil.ok) {
        mainkanSuara('salah');
        setGalatImpor(hasil.galat);
        return;
      }

      if (hasil.bentrokId) {
        mainkanSuara('klik');
        setKandidatBentrok(hasil.dek);
        return;
      }

      await onSimpanDekImpor(hasil.dek);
      mainkanSuara('benar');
      setDialogImporBuka(false);
      setPesanStatus(`Dek "${hasil.dek.judul}" berhasil diimpor ke Galeri.`);
    } catch (err) {
      mainkanSuara('salah');
      const detail = err instanceof Error ? err.message : String(err);
      setGalatImpor([
        {
          lokasi: 'Membaca Berkas',
          pesan: `Berkas tidak dapat dibaca (${detail}).`,
          saran: 'Pilih kembali berkas .json yang tersimpan di perangkat.',
        },
      ]);
    }
  };

  const handleSelesaikanBentrok = async (aksi: 'salinan' | 'timpa') => {
    if (!kandidatBentrok) {
      return;
    }
    const dekSimpan =
      aksi === 'salinan' ? buatSalinanDek(kandidatBentrok) : kandidatBentrok;
    await onSimpanDekImpor(dekSimpan);
    mainkanSuara('benar');
    setKandidatBentrok(null);
    setDialogImporBuka(false);
    setPesanStatus(
      aksi === 'salinan'
        ? `Dek disimpan sebagai salinan baru: "${dekSimpan.judul}".`
        : `Dek "${dekSimpan.judul}" berhasil diperbarui (ditimpa).`,
    );
  };

  const ringkasanInfoAktif = dekInfoAktif
    ? ringkasDekUntukGaleri(dekInfoAktif)
    : null;

  return (
    <div className="galeri-calm-shell" data-testid="halaman-galeri">
      {/* BILAH ATAS TENANG — MAKSIMAL 3 KELOMPOK ELEMEN */}
      <header className="galeri-calm-topbar" aria-label="Bilah atas Galeri">
        <div className="galeri-calm-brand">
          <h1 className="galeri-calm-title">Galeri Media PID</h1>
        </div>

        <div className="galeri-calm-search-wrap">
          <Search
            size={24}
            strokeWidth={2.5}
            className="galeri-calm-search-icon"
            aria-hidden="true"
          />
          <label htmlFor="galeri-search-input" className="sr-only">
            Cari dek pembelajaran
          </label>
          <input
            id="galeri-search-input"
            type="search"
            className="galeri-calm-search"
            placeholder="Cari judul atau mapel..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            data-testid="galeri-search-input"
          />
          {cari && (
            <button
              type="button"
              className="galeri-calm-search-clear"
              aria-label="Hapus pencarian"
              onClick={() => setCari('')}
            >
              <X size={20} strokeWidth={2.75} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="galeri-calm-actions">
          <button
            type="button"
            className="galeri-neutral-btn"
            data-testid="btn-buat-dek"
            onClick={() => {
              mainkanSuara('klik');
              onBuatDekBaru();
            }}
          >
            <Plus size={24} strokeWidth={2.75} aria-hidden="true" />
            Buat Dek
          </button>

          <button
            type="button"
            className="galeri-neutral-btn"
            data-testid="btn-impor-json"
            onClick={() => bukaDialogImpor('json')}
          >
            <FileUp size={24} strokeWidth={2.5} aria-hidden="true" />
            Impor
          </button>

          <button
            type="button"
            className="galeri-quiet-text-btn"
            data-testid="btn-uji-pid"
            onClick={() => {
              mainkanSuara('klik');
              onBukaUjiPid();
            }}
          >
            <Wrench size={22} strokeWidth={2.5} aria-hidden="true" />
            Uji PID
          </button>
        </div>
      </header>

      {/* FILTER ADAPTIF — TERSEMBUNYI OTOMATIS SAAT <= 1 MAPEL DAN <= 1 KELAS */}
      {tampilkanFilter && (
        <section
          className="galeri-adaptive-filters"
          aria-label="Filter mata pelajaran dan kelas"
          data-testid="galeri-adaptive-filters"
        >
          {opsiFilter.daftarMapel.length > 1 && (
            <div className="galeri-filter-group" role="group" aria-label="Filter Mapel">
              <button
                type="button"
                className="galeri-filter-chip"
                data-active={filterMapel === '' ? 'true' : 'false'}
                onClick={() => setFilterMapel('')}
              >
                Semua Mapel
              </button>
              {opsiFilter.daftarMapel.map((m) => (
                <button
                  key={m}
                  type="button"
                  className="galeri-filter-chip"
                  data-active={
                    filterMapel.toLowerCase() === m.toLowerCase()
                      ? 'true'
                      : 'false'
                  }
                  onClick={() => setFilterMapel(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          {opsiFilter.daftarKelas.length > 1 && (
            <div className="galeri-filter-group" role="group" aria-label="Filter Kelas">
              <button
                type="button"
                className="galeri-filter-chip"
                data-active={filterKelas === '' ? 'true' : 'false'}
                onClick={() => setFilterKelas('')}
              >
                Semua Kelas
              </button>
              {opsiFilter.daftarKelas.map((k) => {
                const str = String(k) as '7' | '8' | '9';
                return (
                  <button
                    key={k}
                    type="button"
                    className="galeri-filter-chip"
                    data-active={filterKelas === str ? 'true' : 'false'}
                    onClick={() => setFilterKelas(str)}
                  >
                    Kelas {k}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* PERINGATAN STORAGE ATAU UMPAN BALIK TENANG */}
      {peringatanStorage && (
        <div
          className="galeri-calm-notice is-warning"
          role="status"
          aria-live="polite"
          data-testid="galeri-storage-warning"
        >
          <AlertTriangle size={24} strokeWidth={2.5} aria-hidden="true" />
          <span>{peringatanStorage}</span>
        </div>
      )}

      {pesanStatus && (
        <div
          className="galeri-calm-notice is-info"
          role="status"
          aria-live="polite"
          data-testid="galeri-status-banner"
        >
          <span>{pesanStatus}</span>
          <button
            type="button"
            className="galeri-notice-dismiss"
            aria-label="Tutup pemberitahuan"
            onClick={() => setPesanStatus(null)}
          >
            <X size={20} strokeWidth={2.75} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* AREA GRID DEK — RUANG KOSONG TENANG (3 KOLOM @ 1920px, 2 KOLOM @ 1366px) */}
      <main className="galeri-calm-main" aria-label="Daftar dek pembelajaran">
        {daftarTampil.length === 0 ? (
          <div className="galeri-calm-empty" data-testid="galeri-empty-state">
            <h2 className="t-h2">
              {daftarDek.length === 0
                ? 'Belum ada dek di Galeri'
                : 'Tidak ada dek yang cocok'}
            </h2>
            <p className="t-caption">
              {daftarDek.length === 0
                ? 'Impor berkas JSON dek pembelajaran atau pulihkan dek bawaan BPUPKI.'
                : 'Coba ubah kata kunci pencarian atau hapus filter yang aktif.'}
            </p>
            <div className="galeri-empty-actions">
              {daftarDek.length === 0 ? (
                <>
                  <button
                    type="button"
                    className="galeri-primary-btn"
                    onClick={() => {
                      mainkanSuara('klik');
                      onBuatDekBaru();
                    }}
                  >
                    <Plus size={24} strokeWidth={2.75} aria-hidden="true" />
                    Buat Dek Baru
                  </button>
                  <button
                    type="button"
                    className="galeri-neutral-btn"
                    onClick={() => {
                      mainkanSuara('klik');
                      void onPulihkanDekBawaan();
                    }}
                  >
                    <RotateCcw size={24} strokeWidth={2.5} aria-hidden="true" />
                    Pulihkan Bawaan
                  </button>
                  <button
                    type="button"
                    className="galeri-neutral-btn"
                    onClick={() => bukaDialogImpor('json')}
                  >
                    <FileUp size={24} strokeWidth={2.5} aria-hidden="true" />
                    Impor
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="galeri-neutral-btn"
                  onClick={() => {
                    setCari('');
                    setFilterMapel('');
                    setFilterKelas('');
                  }}
                >
                  Tampilkan Semua Dek
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="galeri-anti-grid" data-testid="galeri-deck-grid">
            {daftarTampil.map((dek) => {
              const ringkasan = ringkasDekUntukGaleri(dek);
              const menuTerbuka = menuTerbukaId === dek.id;

              return (
                <article
                  key={dek.id}
                  className="galeri-deck-card"
                  data-testid={`deck-card-${dek.id}`}
                >
                  {/* BARIS ATAS: LAPIS 1 KONTEKS TENANG + TOMBOL IKON ⋯ */}
                  <div className="galeri-card-top">
                    <p
                      className="galeri-card-context"
                      data-testid="card-layer-context"
                    >
                      {ringkasan.konteksBaris}
                    </p>

                    <div className="galeri-card-menu-root" data-card-menu-root>
                      <button
                        type="button"
                        className="galeri-more-btn"
                        aria-label={`Opsi dek ${dek.judul}`}
                        aria-haspopup="menu"
                        aria-expanded={menuTerbuka}
                        data-testid={`btn-menu-dek-${dek.id}`}
                        onClick={() => {
                          mainkanSuara('klik');
                          setMenuTerbukaId(menuTerbuka ? null : dek.id);
                        }}
                      >
                        <MoreHorizontal
                          size={26}
                          strokeWidth={2.75}
                          aria-hidden="true"
                        />
                      </button>

                      {menuTerbuka && (
                        <div
                          className="galeri-card-popover"
                          role="menu"
                          aria-label={`Menu manajemen ${dek.judul}`}
                          data-testid={`popover-dek-${dek.id}`}
                        >
                          <button
                            type="button"
                            role="menuitem"
                            className="galeri-popover-item"
                            data-testid="menu-item-edit-isi"
                            onClick={() => {
                              mainkanSuara('klik');
                              setMenuTerbukaId(null);
                              onEditDek(dek);
                            }}
                          >
                            <Pencil size={22} strokeWidth={2.5} aria-hidden="true" />
                            Edit Isi
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            className="galeri-popover-item"
                            data-testid="menu-item-info"
                            onClick={() => {
                              mainkanSuara('klik');
                              bukaModalInfo(dek);
                            }}
                          >
                            <Info size={22} strokeWidth={2.5} aria-hidden="true" />
                            Info &amp; Ubah Dek
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            className="galeri-popover-item"
                            data-testid="menu-item-duplikat"
                            onClick={() => void handleDuplikat(dek)}
                          >
                            <Copy size={22} strokeWidth={2.5} aria-hidden="true" />
                            Duplikat
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            className="galeri-popover-item"
                            data-testid="menu-item-ekspor"
                            onClick={() => handleEksporDek(dek)}
                          >
                            <Download
                              size={22}
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                            Ekspor JSON
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            className="galeri-popover-item is-danger"
                            data-testid="menu-item-hapus"
                            onClick={() => {
                              mainkanSuara('klik');
                              setMenuTerbukaId(null);
                              setDekKonfirmasiHapus(dek);
                            }}
                          >
                            <Trash2
                              size={22}
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                            Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* LAPIS 2: JUDUL DEK DOMINAN (MAKS 2 BARIS) */}
                  <h2
                    className="galeri-card-title"
                    data-testid="card-layer-title"
                  >
                    {dek.judul}
                  </h2>

                  {/* LAPIS 3: RINGKASAN SINGKAT (NOL HUJAN BADGE) */}
                  <p
                    className="galeri-card-summary"
                    data-testid="card-layer-summary"
                  >
                    {ringkasan.teksRingkas}
                  </p>

                  {/* AKSI KARTU: MAKS 1 PRIMER + 1 SEKUNDER TENANG */}
                  <div className="galeri-card-actions">
                    <button
                      type="button"
                      className="galeri-primary-btn"
                      data-testid={`btn-mulai-belajar-${dek.id}`}
                      onClick={() => {
                        mainkanSuara('klik');
                        onMulaiDek(dek, 'pembelajaran');
                      }}
                    >
                      <Play size={24} strokeWidth={2.75} aria-hidden="true" />
                      Mulai Belajar
                    </button>

                    {ringkasan.punyaGame && (
                      <button
                        type="button"
                        className="galeri-secondary-btn"
                        data-testid={`btn-mulai-arena-${dek.id}`}
                        onClick={() => {
                          mainkanSuara('klik');
                          onMulaiDek(dek, 'arena');
                        }}
                      >
                        <Trophy
                          size={22}
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                        Arena
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* MODAL INFO & UBAH DEK */}
      <Dialog
        terbuka={dekInfoAktif !== null && formMeta !== null}
        judul="Info & Ubah Dek"
        lebar="lebar"
        onTutup={() => {
          setDekInfoAktif(null);
          setFormMeta(null);
          setGalatMeta(null);
        }}
      >
        {dekInfoAktif && formMeta && ringkasanInfoAktif && (
          <form
            className="galeri-meta-form"
            onSubmit={(e) => void handleSimpanMetadata(e)}
            data-testid="form-info-ubah-dek"
          >
            <div className="galeri-meta-overview">
              <span>
                Total <strong>{ringkasanInfoAktif.jumlahSlide} slide</strong> (
                {ringkasanInfoAktif.jumlahSlideMateri} materi/interaktif,{' '}
                {ringkasanInfoAktif.jumlahSlideGame} kuis/permainan)
              </span>
            </div>

            {galatMeta && (
              <div className="galeri-form-error" role="alert">
                <AlertTriangle size={22} strokeWidth={2.5} aria-hidden="true" />
                <span>{galatMeta}</span>
              </div>
            )}

            <div className="galeri-form-field">
              <label htmlFor="meta-judul">Judul Dek</label>
              <input
                id="meta-judul"
                type="text"
                value={formMeta.judul}
                onChange={(e) =>
                  setFormMeta({...formMeta, judul: e.target.value})
                }
                required
              />
            </div>

            <div className="galeri-form-row-2">
              <div className="galeri-form-field">
                <label htmlFor="meta-mapel">Mata Pelajaran</label>
                <input
                  id="meta-mapel"
                  type="text"
                  list="saran-mapel-list"
                  value={formMeta.mapel}
                  onChange={(e) =>
                    setFormMeta({...formMeta, mapel: e.target.value})
                  }
                  required
                />
                <datalist id="saran-mapel-list">
                  {SARAN_MAPEL.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>

              <div className="galeri-form-row-4">
                <div className="galeri-form-field">
                  <label htmlFor="meta-kelas">Kelas</label>
                  <select
                    id="meta-kelas"
                    value={formMeta.kelas}
                    onChange={(e) =>
                      setFormMeta({
                        ...formMeta,
                        kelas: Number(e.target.value) as 7 | 8 | 9,
                      })
                    }
                  >
                    <option value={7}>7</option>
                    <option value={8}>8</option>
                    <option value={9}>9</option>
                  </select>
                </div>

                <div className="galeri-form-field">
                  <label htmlFor="meta-semester">Semester</label>
                  <select
                    id="meta-semester"
                    value={formMeta.semester}
                    onChange={(e) =>
                      setFormMeta({
                        ...formMeta,
                        semester: Number(e.target.value) as 1 | 2,
                      })
                    }
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </div>

                <div className="galeri-form-field">
                  <label htmlFor="meta-bab">Bab</label>
                  <input
                    id="meta-bab"
                    type="number"
                    min={1}
                    max={99}
                    value={formMeta.bab}
                    onChange={(e) =>
                      setFormMeta({...formMeta, bab: e.target.value})
                    }
                    required
                  />
                </div>

                <div className="galeri-form-field">
                  <label htmlFor="meta-pertemuan">Pertemuan</label>
                  <input
                    id="meta-pertemuan"
                    type="number"
                    min={1}
                    max={99}
                    value={formMeta.pertemuan}
                    onChange={(e) =>
                      setFormMeta({...formMeta, pertemuan: e.target.value})
                    }
                    required
                  />
                </div>
              </div>
            </div>

            <div className="galeri-form-field">
              <label htmlFor="meta-tp">Tujuan Pembelajaran (TP)</label>
              <textarea
                id="meta-tp"
                rows={3}
                value={formMeta.tp}
                onChange={(e) =>
                  setFormMeta({...formMeta, tp: e.target.value})
                }
                required
              />
            </div>

            <div className="galeri-form-footer">
              <button
                type="button"
                className="galeri-neutral-btn"
                onClick={() => {
                  setDekInfoAktif(null);
                  setFormMeta(null);
                }}
              >
                Batal
              </button>
              <button
                type="submit"
                className="galeri-primary-btn"
                data-testid="btn-simpan-metadata"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        )}
      </Dialog>

      {/* MODAL IMPOR TERPADU (JSON VERSI 1 & EXCEL .XLSX) */}
      <Dialog
        terbuka={dialogImporBuka}
        judul="Impor Dek Pembelajaran"
        lebar="lebar"
        onTutup={() => {
          setDialogImporBuka(false);
          setGalatImpor([]);
          setKandidatBentrok(null);
        }}
      >
        <div className="galeri-impor-body" data-testid="dialog-impor-json">
          <div
            className="galeri-impor-tabs"
            role="tablist"
            aria-label="Format berkas impor"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tabImpor === 'json'}
              className="galeri-impor-tab"
              data-active={tabImpor === 'json' ? 'true' : 'false'}
              data-testid="tab-impor-json"
              onClick={() => {
                mainkanSuara('klik');
                setTabImpor('json');
                setGalatImpor([]);
                setKandidatBentrok(null);
              }}
            >
              <FileUp size={22} strokeWidth={2.5} aria-hidden="true" />
              Berkas JSON (v1)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tabImpor === 'excel'}
              className="galeri-impor-tab"
              data-active={tabImpor === 'excel' ? 'true' : 'false'}
              data-testid="tab-impor-excel"
              onClick={() => {
                mainkanSuara('klik');
                setTabImpor('excel');
                setGalatImpor([]);
                setKandidatBentrok(null);
              }}
            >
              <FileSpreadsheet size={22} strokeWidth={2.5} aria-hidden="true" />
              Berkas Excel (.xlsx)
            </button>
          </div>

          {tabImpor === 'json' ? (
            <>
              <p className="galeri-impor-intro">
                Pilih berkas <strong>.json</strong> hasil Ekspor JSON (amplop{' '}
                <code>versi: 1</code>) dari perangkat Anda. Data yang sudah ada di
                Galeri tidak akan ditimpa tanpa persetujuan Anda.
              </p>

              <input
                ref={inputFileRef}
                type="file"
                accept=".json,application/json"
                className="sr-only"
                data-testid="input-file-impor-json"
                onChange={(e) => void handlePilihBerkasJson(e)}
              />

              <div className="galeri-impor-picker">
                <button
                  type="button"
                  className="galeri-primary-btn"
                  onClick={() => inputFileRef.current?.click()}
                >
                  <FileUp size={24} strokeWidth={2.75} aria-hidden="true" />
                  Pilih Berkas JSON
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="galeri-impor-intro">
                Susun materi dan soal di Microsoft Excel atau LibreOffice memakai
                template resmi (sheet <strong>Info</strong>, <strong>Slide</strong>,
                serta opsional <strong>PG</strong>, <strong>Jodoh</strong>, dan{' '}
                <strong>Linimasa</strong>), lalu unggah berkas <strong>.xlsx</strong>{' '}
                di sini.
              </p>

              <input
                ref={inputExcelRef}
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                data-testid="input-file-impor-excel"
                onChange={(e) => void handlePilihBerkasExcel(e)}
              />

              <div className="galeri-impor-picker">
                <button
                  type="button"
                  className="galeri-primary-btn"
                  data-testid="btn-pilih-excel"
                  onClick={() => inputExcelRef.current?.click()}
                >
                  <FileSpreadsheet size={24} strokeWidth={2.75} aria-hidden="true" />
                  Pilih Berkas Excel (.xlsx)
                </button>
                <button
                  type="button"
                  className="galeri-neutral-btn"
                  data-testid="btn-unduh-template-excel"
                  onClick={handleUnduhTemplateExcel}
                >
                  <Download size={22} strokeWidth={2.5} aria-hidden="true" />
                  Unduh Template Excel
                </button>
              </div>
            </>
          )}

          {galatImpor.length > 0 && (
            <div
              className="galeri-impor-errors"
              role="alert"
              data-testid="impor-error-box"
            >
              <p className="galeri-impor-error-title">
                <AlertTriangle size={22} strokeWidth={2.5} aria-hidden="true" />
                Berkas tidak dapat diimpor ({galatImpor.length} temuan):
              </p>
              <ul className="galeri-impor-error-list">
                {galatImpor.slice(0, 6).map((g, idx) => (
                  <li key={idx}>
                    <strong>{g.lokasi}:</strong> {g.pesan} <em>{g.saran}</em>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {kandidatBentrok && (
            <div
              className="galeri-impor-conflict"
              role="region"
              aria-label="Konfirmasi bentrok ID dek"
              data-testid="impor-conflict-box"
            >
              <p className="galeri-impor-conflict-title">
                Dek dengan ID sama sudah ada di Galeri
              </p>
              <p className="galeri-impor-conflict-desc">
                Berkas berisi dek <strong>“{kandidatBentrok.judul}”</strong> (
                {kandidatBentrok.slide.length} slide). Pilih cara menyimpannya:
              </p>
              <div className="galeri-impor-conflict-actions">
                <button
                  type="button"
                  className="galeri-primary-btn"
                  data-testid="btn-impor-salinan-baru"
                  onClick={() => void handleSelesaikanBentrok('salinan')}
                >
                  Simpan sebagai Salinan Baru
                </button>
                <button
                  type="button"
                  className="galeri-neutral-btn"
                  data-testid="btn-impor-timpa"
                  onClick={() => void handleSelesaikanBentrok('timpa')}
                >
                  Timpa Dek yang Ada
                </button>
              </div>
            </div>
          )}
        </div>
      </Dialog>

      {/* MODAL KONFIRMASI HAPUS (TANPA confirm()) */}
      <Dialog
        terbuka={dekKonfirmasiHapus !== null}
        judul="Hapus Dek dari Galeri?"
        onTutup={() => setDekKonfirmasiHapus(null)}
      >
        {dekKonfirmasiHapus && (
          <div className="galeri-delete-body" data-testid="dialog-hapus-dek">
            <p>
              Dek <strong>“{dekKonfirmasiHapus.judul}”</strong> akan dihapus
              dari penyimpanan lokal perangkat ini.
            </p>
            <p className="galeri-delete-hint">
              Disarankan mengekspor berkas JSON terlebih dahulu jika ingin
              menyimpan cadangan.
            </p>
            <div className="galeri-form-footer">
              <button
                type="button"
                className="galeri-neutral-btn"
                onClick={() => setDekKonfirmasiHapus(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="galeri-danger-btn"
                data-testid="btn-konfirmasi-hapus-dek"
                onClick={() => void handleKonfirmasiHapus()}
              >
                <Trash2 size={22} strokeWidth={2.5} aria-hidden="true" />
                Hapus Dek
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
