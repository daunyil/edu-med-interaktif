import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Clock,
  Columns3,
  Copy,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Gamepad2,
  GitBranch,
  GripVertical,
  Image,
  Layers,
  LayoutTemplate,
  Link2,
  ListChecks,
  MapPin,
  Maximize2,
  PanelRight,
  Play,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Settings2,
  Trash2,
  Undo2,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {mainkanSuara} from '../audio/sfx';
import {eksporDekKeJsonV1} from '../data/deckStore';
import {eksporPertemuanKeExcel} from '../data/excelPertemuan';
import {
  adalahTipeArena,
  buatIdUnik,
  buatSlideDefault,
  klasifikasiPertemuan,
  parseTempelTeksKeSlide,
  SARAN_MAPEL,
  ubahUrutanSlide,
  validasiPertemuan,
  type GalatValidasiPertemuan,
} from '../data/pertemuanValidation';
import type {Pertemuan, Slide} from '../data/types';
import {Dialog} from '../ui/Dialog';
import {
  bisaRedo,
  bisaUndo,
  buatRiwayatEditor,
  catatPerubahanRiwayat,
  redoRiwayat,
  undoRiwayat,
  type RiwayatEditorState,
} from './editorHistory';
import {
  KATALOG_TEMPLATE_PERTEMUAN,
  terapkanTemplateKeDek,
  type TemplatePertemuan,
} from './editorTemplates';
import {SlideFormInspector} from './SlideFormInspector';
import {SlideLiveCanvas} from './SlideLiveCanvas';

export type FokusPanelEditor = 'info' | number;
type ModeTampilanEditor = 'studio' | 'form';

interface EditorPertemuanViewProps {
  pertemuanAwal: Pertemuan;
  fokusAwal?: FokusPanelEditor;
  adaPerubahanAwal?: boolean;
  onSimpan: (pertemuan: Pertemuan) => Promise<void> | void;
  onPratinjau: (
    pertemuan: Pertemuan,
    fokusAktif: FokusPanelEditor,
    adaPerubahan: boolean,
  ) => void;
  onKembali: () => void;
}

const KATALOG_BLOK_MATERI: Array<{
  tipe: Slide['tipe'];
  label: string;
  desc: string;
  Ikon: typeof BookOpen;
}> = [
  {tipe: 'judul', label: 'Judul & TP', desc: 'Sampul pembuka + Tujuan Pembelajaran', Ikon: BookOpen},
  {tipe: 'materi', label: 'Materi Teks', desc: 'Fokus teks, poin, sorotan, atau teks + gambar', Ikon: FileText},
  {tipe: 'media', label: 'Media Besar', desc: 'Gambar, ilustrasi, atau video offline penuh', Ikon: Image},
  {tipe: 'linimasa', label: 'Linimasa', desc: 'Garis waktu kronologis interaktif', Ikon: Clock},
  {tipe: 'eksplorasi', label: 'Eksplorasi Tab', desc: 'Tab berprogres X/N ✓ untuk bahas konsep', Ikon: Layers},
  {tipe: 'ungkap', label: 'Ungkap Kasus', desc: 'Kartu pertanyaan diskusi buka-tutup', Ikon: Eye},
  {tipe: 'kartu_kilat', label: 'Kartu Kilat 3D', desc: 'Flashcard bolak-balik istilah kunci', Ikon: RotateCw},
  {tipe: 'hotspot', label: 'Hotspot & Peta', desc: 'Label diagram atau peta perjalanan beranimasi', Ikon: MapPin},
  {tipe: 'kesimpulan', label: 'Kesimpulan', desc: 'Ringkasan poin + pertanyaan refleksi', Ikon: CheckCircle2},
];

const KATALOG_BLOK_ARENA: Array<{
  tipe: Slide['tipe'];
  label: string;
  desc: string;
  Ikon: typeof ListChecks;
}> = [
  {tipe: 'kuis_pg', label: 'Kuis PG', desc: 'Pilihan ganda (Mode Latihan & Mode Tim)', Ikon: ListChecks},
  {tipe: 'jodohkan', label: 'Jodohkan', desc: 'Pasangkan kartu (Mode Latihan & Tim)', Ikon: Link2},
  {tipe: 'susun_linimasa', label: 'Susun Linimasa', desc: 'Urutkan peristiwa (Mode Latihan & Tim)', Ikon: GitBranch},
  {tipe: 'sortir_kategori', label: 'Pilah Kategori', desc: 'Seret/ketuk kartu ke kategori (Latihan & Tim)', Ikon: FolderKanban},
  {tipe: 'podium', label: 'Podium Juara', desc: 'Peringkat juara, konfeti, & 3 penghargaan', Ikon: Award},
];

function infoTipeSlide(tipe: Slide['tipe']) {
  const semua = [...KATALOG_BLOK_MATERI, ...KATALOG_BLOK_ARENA];
  return (
    semua.find((x) => x.tipe === tipe) ?? {
      tipe,
      label: tipe,
      desc: '',
      Ikon: FileText,
    }
  );
}

function buatNamaBerkasAman(judul: string, ekstensi: string): string {
  const slug = judul
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || 'dek-pembelajaran'}.${ekstensi}`;
}

function unduhBlob(blob: Blob, namaBerkas: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = namaBerkas;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function EditorPertemuanView({
  pertemuanAwal,
  fokusAwal,
  adaPerubahanAwal = false,
  onSimpan,
  onPratinjau,
  onKembali,
}: EditorPertemuanViewProps) {
  const [riwayat, setRiwayat] = useState<RiwayatEditorState>(() =>
    buatRiwayatEditor(pertemuanAwal),
  );
  const draft = riwayat.sekarang;

  const [fokusPanel, setFokusPanel] = useState<FokusPanelEditor>(() => {
    if (fokusAwal === 'info') {
      return 'info';
    }
    if (
      typeof fokusAwal === 'number' &&
      fokusAwal >= 0 &&
      fokusAwal < pertemuanAwal.slide.length
    ) {
      return fokusAwal;
    }
    return pertemuanAwal.slide.length > 0 ? 0 : 'info';
  });
  const [modeTampilan, setModeTampilan] = useState<ModeTampilanEditor>('studio');
  const [adaPerubahan, setAdaPerubahan] = useState(adaPerubahanAwal);
  const [dialogTambahBlok, setDialogTambahBlok] = useState(false);
  const [dialogTempelTeks, setDialogTempelTeks] = useState(false);
  const [dialogTemplate, setDialogTemplate] = useState(false);
  const [dialogBatalEdit, setDialogBatalEdit] = useState(false);
  const [menuEksporTerbuka, setMenuEksporTerbuka] = useState(false);
  const [teksTempel, setTeksTempel] = useState('');
  const [galatValidasi, setGalatValidasi] = useState<GalatValidasiPertemuan[]>(
    [],
  );
  const [pesanStatus, setPesanStatus] = useState<string | null>(null);
  const [dragIndeks, setDragIndeks] = useState<number | null>(null);
  const [dropIndeks, setDropIndeks] = useState<number | null>(null);

  const eksporRef = useRef<HTMLDivElement | null>(null);

  const ringkasan = useMemo(() => klasifikasiPertemuan(draft), [draft]);
  const dapatUndo = bisaUndo(riwayat);
  const dapatRedo = bisaRedo(riwayat);

  // Tutup popover Ekspor saat klik di luar
  useEffect(() => {
    if (!menuEksporTerbuka) {
      return;
    }
    const onPointerDown = (e: PointerEvent) => {
      if (eksporRef.current && !eksporRef.current.contains(e.target as Node)) {
        setMenuEksporTerbuka(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [menuEksporTerbuka]);

  const perbaruiDraft = useCallback(
    (updater: (prev: Pertemuan) => Pertemuan) => {
      setRiwayat((prev) =>
        catatPerubahanRiwayat(prev, updater(prev.sekarang)),
      );
      setAdaPerubahan(true);
      setPesanStatus(null);
    },
    [],
  );

  const sesuaikanFokus = useCallback((jumlahSlide: number) => {
    setFokusPanel((prev) => {
      if (prev === 'info') {
        return 'info';
      }
      if (jumlahSlide <= 0) {
        return 'info';
      }
      return Math.min(prev, jumlahSlide - 1);
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (!bisaUndo(riwayat)) {
      return;
    }
    mainkanSuara('klik');
    const hasil = undoRiwayat(riwayat);
    setRiwayat(hasil);
    sesuaikanFokus(hasil.sekarang.slide.length);
    setAdaPerubahan(true);
    setPesanStatus('Perubahan terakhir diurungkan.');
  }, [riwayat, sesuaikanFokus]);

  const handleRedo = useCallback(() => {
    if (!bisaRedo(riwayat)) {
      return;
    }
    mainkanSuara('klik');
    const hasil = redoRiwayat(riwayat);
    setRiwayat(hasil);
    sesuaikanFokus(hasil.sekarang.slide.length);
    setAdaPerubahan(true);
    setPesanStatus('Perubahan dikembalikan.');
  }, [riwayat, sesuaikanFokus]);

  // Pintasan keyboard Ctrl+Z / Ctrl+Y (saat tidak sedang mengetik di kolom teks)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) {
        return;
      }
      const k = event.key.toLowerCase();
      if (k === 'z' && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
      } else if (k === 'y' || (k === 'z' && event.shiftKey)) {
        event.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const bersihkanSlideSebelumValidasi = (p: Pertemuan): Pertemuan => ({
    ...p,
    slide: p.slide.map((s) => {
      if (s.tipe === 'eksplorasi') {
        return {
          ...s,
          tab: s.tab.map((t) => ({
            ...t,
            poin: t.poin.map((x) => x.trim()).filter(Boolean),
          })),
        };
      }
      if (s.tipe === 'kesimpulan') {
        return {
          ...s,
          poin: s.poin.map((x) => x.trim()).filter(Boolean),
        };
      }
      return s;
    }),
  });

  const handleTambahSlide = (tipe: Slide['tipe']) => {
    mainkanSuara('klik');
    const slideBaru = buatSlideDefault(tipe);
    const indeksSisip =
      typeof fokusPanel === 'number' ? fokusPanel + 1 : draft.slide.length;
    perbaruiDraft((prev) => {
      const baru = [...prev.slide];
      baru.splice(indeksSisip, 0, slideBaru);
      return {...prev, slide: baru};
    });
    setFokusPanel(indeksSisip);
    setDialogTambahBlok(false);
  };

  const handlePindahSlideKe = (dari: number, ke: number) => {
    if (
      dari === ke ||
      dari < 0 ||
      ke < 0 ||
      dari >= draft.slide.length ||
      ke >= draft.slide.length
    ) {
      return;
    }
    mainkanSuara('klik');
    perbaruiDraft((prev) => ({
      ...prev,
      slide: ubahUrutanSlide(prev.slide, dari, ke),
    }));
    setFokusPanel((prev) => {
      if (prev === dari) {
        return ke;
      }
      if (typeof prev === 'number') {
        if (dari < prev && ke >= prev) {
          return prev - 1;
        }
        if (dari > prev && ke <= prev) {
          return prev + 1;
        }
      }
      return prev;
    });
  };

  const handleDuplikatSlide = (indeks: number) => {
    mainkanSuara('klik');
    const asal = draft.slide[indeks];
    if (!asal) {
      return;
    }
    const salinan = {
      ...(JSON.parse(JSON.stringify(asal)) as Slide),
      id: buatIdUnik(`s-${asal.tipe}`),
      judul: `${asal.judul} (2)`,
    };
    perbaruiDraft((prev) => {
      const baru = [...prev.slide];
      baru.splice(indeks + 1, 0, salinan);
      return {...prev, slide: baru};
    });
    setFokusPanel(indeks + 1);
  };

  const handleHapusSlide = (indeks: number) => {
    if (draft.slide.length <= 1) {
      return;
    }
    mainkanSuara('klik');
    perbaruiDraft((prev) => ({
      ...prev,
      slide: prev.slide.filter((_, i) => i !== indeks),
    }));
    if (fokusPanel === indeks) {
      setFokusPanel(Math.max(0, indeks - 1));
    } else if (typeof fokusPanel === 'number' && fokusPanel > indeks) {
      setFokusPanel(fokusPanel - 1);
    }
  };

  const handleKonversiTempelTeks = () => {
    const tambahan = parseTempelTeksKeSlide(teksTempel);
    if (tambahan.length === 0) {
      return;
    }
    mainkanSuara('benar');
    const posisiAwal = draft.slide.length;
    perbaruiDraft((prev) => ({
      ...prev,
      slide: [...prev.slide, ...tambahan],
    }));
    setFokusPanel(posisiAwal);
    setTeksTempel('');
    setDialogTempelTeks(false);
  };

  const handleTerapkanTemplate = (idTemplate: TemplatePertemuan['id']) => {
    const hasil = terapkanTemplateKeDek(draft, idTemplate);
    if (!hasil) {
      return;
    }
    mainkanSuara('benar');
    perbaruiDraft(() => hasil);
    setFokusPanel(0);
    setDialogTemplate(false);
    setGalatValidasi([]);
    setPesanStatus(
      'Template alur pertemuan diterapkan. Tekan Urungkan bila ingin kembali.',
    );
  };

  const handleSimpanKlik = async () => {
    const bersih = bersihkanSlideSebelumValidasi(draft);
    const cek = validasiPertemuan(bersih);
    if (!cek.ok) {
      mainkanSuara('salah');
      setGalatValidasi(cek.galat);
      return;
    }
    setGalatValidasi([]);
    setRiwayat((prev) => ({...prev, sekarang: cek.data}));
    await onSimpan(cek.data);
    mainkanSuara('benar');
    setAdaPerubahan(false);
    setPesanStatus('Pertemuan tersimpan ke Galeri offline.');
  };

  const handlePratinjauKlik = () => {
    const bersih = bersihkanSlideSebelumValidasi(draft);
    const cek = validasiPertemuan(bersih);
    if (!cek.ok) {
      mainkanSuara('salah');
      setGalatValidasi(cek.galat);
      return;
    }
    setGalatValidasi([]);
    mainkanSuara('klik');
    onPratinjau(cek.data, fokusPanel, adaPerubahan);
  };

  const handleEksporLangsung = (format: 'json' | 'excel') => {
    setMenuEksporTerbuka(false);
    const bersih = bersihkanSlideSebelumValidasi(draft);
    const cek = validasiPertemuan(bersih);
    if (!cek.ok) {
      mainkanSuara('salah');
      setGalatValidasi(cek.galat);
      return;
    }
    setGalatValidasi([]);
    mainkanSuara('benar');

    if (format === 'json') {
      const jsonStr = eksporDekKeJsonV1(cek.data);
      const blob = new Blob([jsonStr], {type: 'application/json;charset=utf-8'});
      unduhBlob(blob, buatNamaBerkasAman(cek.data.judul, 'json'));
      setPesanStatus('Berkas JSON (versi 1) berhasil diunduh.');
    } else {
      const bytes = eksporPertemuanKeExcel(cek.data);
      const salinan = new Uint8Array(bytes.byteLength);
      salinan.set(bytes);
      const blob = new Blob([salinan.buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      unduhBlob(blob, buatNamaBerkasAman(cek.data.judul, 'xlsx'));
      setPesanStatus('Berkas Excel (.xlsx) berhasil diunduh.');
    }
  };

  const slideTerpilih =
    typeof fokusPanel === 'number' ? draft.slide[fokusPanel] ?? null : null;
  const indeksAktif = typeof fokusPanel === 'number' ? fokusPanel : -1;

  return (
    <div
      className="player-shell editor-shell editor-calm-shell editor-studio-shell"
      data-view-mode={modeTampilan}
      data-testid="editor-view"
    >
      {/* BILAH ATAS STUDIO (3 kelompok tenang) */}
      <header className="studio-topbar" aria-label="Bilah Studio Editor">
        {/* Kelompok Kiri: Galeri + Info Dek + Status Simpan */}
        <div className="studio-bar-group is-left">
          <button
            type="button"
            className="studio-btn is-ghost"
            data-testid="btn-editor-kembali"
            onClick={() => {
              mainkanSuara('klik');
              if (adaPerubahan) {
                setDialogBatalEdit(true);
              } else {
                onKembali();
              }
            }}
          >
            <ArrowLeft size={22} strokeWidth={2.75} aria-hidden="true" />
            Galeri
          </button>

          <button
            type="button"
            className="studio-deck-pill"
            data-active={fokusPanel === 'info' ? 'true' : 'false'}
            data-testid="btn-edit-info"
            title="Ubah Judul, Mapel, Kelas, & Tujuan Pembelajaran"
            onClick={() => {
              mainkanSuara('klik');
              setFokusPanel('info');
            }}
          >
            <Settings2 size={20} strokeWidth={2.5} aria-hidden="true" />
            <span className="studio-deck-title">
              {draft.judul || 'Info Dek'}
            </span>
          </button>

          <span
            className="ed-save-status"
            data-dirty={adaPerubahan ? 'true' : 'false'}
            data-testid="editor-save-status"
          >
            {adaPerubahan ? (
              <>
                <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
                Belum disimpan
              </>
            ) : (
              <>
                <CheckCircle2 size={18} strokeWidth={2.5} aria-hidden="true" />
                Tersimpan
              </>
            )}
          </span>
        </div>

        {/* Kelompok Tengah: Undo/Redo + Sakelar Studio / Fokus Form */}
        <div className="studio-bar-group is-center">
          <div className="studio-undo-group" role="group" aria-label="Riwayat ubahan">
            <button
              type="button"
              className="studio-icon-btn"
              disabled={!dapatUndo}
              aria-label="Urungkan perubahan terakhir"
              title="Urungkan (Ctrl+Z)"
              data-testid="btn-editor-undo"
              onClick={handleUndo}
            >
              <Undo2 size={20} strokeWidth={2.5} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="studio-icon-btn"
              disabled={!dapatRedo}
              aria-label="Ulangi perubahan"
              title="Ulangi (Ctrl+Y)"
              data-testid="btn-editor-redo"
              onClick={handleRedo}
            >
              <Redo2 size={20} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>

          <div
            className="studio-mode-switch"
            role="group"
            aria-label="Tata letak ruang kerja Editor"
          >
            <button
              type="button"
              className="studio-mode-btn"
              data-active={modeTampilan === 'studio' ? 'true' : 'false'}
              aria-pressed={modeTampilan === 'studio'}
              data-testid="btn-mode-studio"
              onClick={() => {
                mainkanSuara('klik');
                setModeTampilan('studio');
              }}
            >
              <Columns3 size={18} strokeWidth={2.5} aria-hidden="true" />
              Studio
            </button>
            <button
              type="button"
              className="studio-mode-btn"
              data-active={modeTampilan === 'form' ? 'true' : 'false'}
              aria-pressed={modeTampilan === 'form'}
              data-testid="btn-mode-form"
              onClick={() => {
                mainkanSuara('klik');
                setModeTampilan('form');
              }}
            >
              <PanelRight size={18} strokeWidth={2.5} aria-hidden="true" />
              Fokus Form
            </button>
          </div>
        </div>

        {/* Kelompok Kanan: Template, Ekspor, Pratinjau, Simpan */}
        <div className="studio-bar-group is-right">
          <button
            type="button"
            className="studio-btn is-ghost"
            data-testid="btn-buka-template"
            onClick={() => {
              mainkanSuara('klik');
              setDialogTemplate(true);
            }}
          >
            <LayoutTemplate size={20} strokeWidth={2.5} aria-hidden="true" />
            Template
          </button>

          <div className="studio-export-wrap" ref={eksporRef}>
            <button
              type="button"
              className="studio-btn is-ghost"
              aria-expanded={menuEksporTerbuka}
              aria-haspopup="menu"
              data-testid="btn-editor-ekspor"
              onClick={() => {
                mainkanSuara('klik');
                setMenuEksporTerbuka((v) => !v);
              }}
            >
              <Download size={20} strokeWidth={2.5} aria-hidden="true" />
              Ekspor
            </button>

            {menuEksporTerbuka && (
              <div
                className="studio-export-popover"
                role="menu"
                aria-label="Pilih format ekspor dek"
                data-testid="popover-ekspor-editor"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="galeri-popover-item"
                  data-testid="btn-ekspor-json-editor"
                  onClick={() => handleEksporLangsung('json')}
                >
                  <FileJson size={20} strokeWidth={2.5} aria-hidden="true" />
                  Ekspor JSON (v1)
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="galeri-popover-item"
                  data-testid="btn-ekspor-excel-editor"
                  onClick={() => handleEksporLangsung('excel')}
                >
                  <FileSpreadsheet size={20} strokeWidth={2.5} aria-hidden="true" />
                  Ekspor Excel (.xlsx)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="studio-btn is-outline"
            data-testid="btn-editor-pratinjau"
            onClick={handlePratinjauKlik}
          >
            <Play size={20} strokeWidth={2.75} aria-hidden="true" />
            Pratinjau
          </button>

          <button
            type="button"
            className="studio-btn is-primary"
            data-testid="btn-editor-simpan"
            onClick={() => void handleSimpanKlik()}
          >
            <Save size={20} strokeWidth={2.75} aria-hidden="true" />
            Simpan
          </button>
        </div>
      </header>

      {/* RUANG KERJA UTAMA: Filmstrip | Live Canvas (mode Studio) | Inspektor */}
      <div className="studio-workspace" data-view-mode={modeTampilan}>
        {/* KOLOM 1: FILMSTRIP SLIDE + DRAG & DROP */}
        <aside className="editor-sidebar studio-filmstrip" aria-label="Susunan daftar slide">
          <div className="editor-sidebar-head">
            <div className="ed-add-row">
              <button
                type="button"
                className="galeri-neutral-btn ed-add-btn"
                data-testid="btn-tambah-blok"
                onClick={() => {
                  mainkanSuara('klik');
                  setDialogTambahBlok(true);
                }}
              >
                <Plus size={20} strokeWidth={2.75} aria-hidden="true" />
                Slide
              </button>

              <button
                type="button"
                className="galeri-quiet-text-btn ed-paste-btn"
                data-testid="btn-tempel-teks"
                title="Tempel beberapa paragraf menjadi slide materi"
                onClick={() => {
                  mainkanSuara('klik');
                  setDialogTempelTeks(true);
                }}
              >
                <ClipboardPaste size={18} strokeWidth={2.5} aria-hidden="true" />
                Tempel
              </button>
            </div>
            <p className="studio-filmstrip-meta t-num">
              {ringkasan.totalSlide} slide · seret untuk urutkan
            </p>
          </div>

          <div className="ed-block-list" role="list">
            {draft.slide.map((s, idx) => {
              const arena = adalahTipeArena(s.tipe);
              const aktif = fokusPanel === idx;
              const {label: labelTipe, Ikon: IkonTipe} = infoTipeSlide(s.tipe);
              const sedangDiseret = dragIndeks === idx;
              const targetJatuh =
                dropIndeks === idx && dragIndeks !== null && dragIndeks !== idx;

              return (
                <div
                  key={s.id}
                  role="listitem"
                  draggable
                  className="ed-block-item"
                  data-active={aktif ? 'true' : 'false'}
                  data-mode={arena ? 'arena' : 'materi'}
                  data-dragging={sedangDiseret ? 'true' : 'false'}
                  data-drop-target={targetJatuh ? 'true' : 'false'}
                  data-testid={`ed-slide-item-${idx}`}
                  onDragStart={(e) => {
                    setDragIndeks(idx);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(idx));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dropIndeks !== idx) {
                      setDropIndeks(idx);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const dariStr = e.dataTransfer.getData('text/plain');
                    const dari =
                      dragIndeks !== null
                        ? dragIndeks
                        : Number.parseInt(dariStr, 10);
                    if (!Number.isNaN(dari)) {
                      handlePindahSlideKe(dari, idx);
                    }
                    setDragIndeks(null);
                    setDropIndeks(null);
                  }}
                  onDragEnd={() => {
                    setDragIndeks(null);
                    setDropIndeks(null);
                  }}
                >
                  <button
                    type="button"
                    className="ed-block-select"
                    aria-current={aktif ? 'true' : undefined}
                    onClick={() => {
                      mainkanSuara('klik');
                      setFokusPanel(idx);
                    }}
                  >
                    <span className="studio-drag-grip" aria-hidden="true">
                      <GripVertical size={16} strokeWidth={2.5} />
                    </span>
                    <span className="ed-block-num t-num">{idx + 1}</span>
                    <span className="ed-block-info">
                      <span className="ed-block-type-line">
                        <IkonTipe size={15} strokeWidth={2.5} aria-hidden="true" />
                        <span>{labelTipe}</span>
                      </span>
                      <span className="ed-block-title">
                        {s.judul || '(Tanpa judul)'}
                      </span>
                    </span>
                  </button>

                  {aktif && (
                    <div
                      className="ed-active-toolbar"
                      role="toolbar"
                      aria-label={`Aksi slide ${idx + 1}`}
                    >
                      <button
                        type="button"
                        className="ed-ctrl-icon"
                        disabled={idx === 0}
                        aria-label={`Pindah slide ${idx + 1} ke atas`}
                        title="Pindah ke atas"
                        data-testid={`btn-naik-${idx}`}
                        onClick={() => handlePindahSlideKe(idx, idx - 1)}
                      >
                        <ArrowUp size={16} strokeWidth={2.75} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="ed-ctrl-icon"
                        disabled={idx === draft.slide.length - 1}
                        aria-label={`Pindah slide ${idx + 1} ke bawah`}
                        title="Pindah ke bawah"
                        data-testid={`btn-turun-${idx}`}
                        onClick={() => handlePindahSlideKe(idx, idx + 1)}
                      >
                        <ArrowDown size={16} strokeWidth={2.75} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="ed-ctrl-icon"
                        aria-label={`Duplikat slide ${idx + 1}`}
                        title="Duplikat slide"
                        data-testid={`btn-duplikat-${idx}`}
                        onClick={() => handleDuplikatSlide(idx)}
                      >
                        <Copy size={16} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="ed-ctrl-icon is-danger"
                        disabled={draft.slide.length <= 1}
                        aria-label={`Hapus slide ${idx + 1}`}
                        title="Hapus slide"
                        data-testid={`btn-hapus-${idx}`}
                        onClick={() => handleHapusSlide(idx)}
                      >
                        <Trash2 size={16} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* KOLOM 2: KANVAS PRATINJAU LANGSUNG 16:9 (khusus Mode Studio) */}
        {modeTampilan === 'studio' && (
          <section
            className="studio-stage-pane"
            aria-label="Kanvas pratinjau langsung"
          >
            <div className="studio-stage-frame">
              <SlideLiveCanvas pertemuan={draft} fokusPanel={fokusPanel} />
            </div>

            <div className="studio-stage-footer">
              <div className="studio-stage-nav">
                <button
                  type="button"
                  className="studio-icon-btn"
                  disabled={indeksAktif <= 0}
                  aria-label="Pratinjau slide sebelumnya"
                  data-testid="btn-canvas-prev"
                  onClick={() => {
                    if (indeksAktif > 0) {
                      mainkanSuara('klik');
                      setFokusPanel(indeksAktif - 1);
                    }
                  }}
                >
                  <ChevronLeft size={22} strokeWidth={2.75} aria-hidden="true" />
                </button>

                <span className="studio-stage-caption t-num">
                  {fokusPanel === 'info'
                    ? 'Sampul & Info Dek'
                    : `Slide ${indeksAktif + 1} / ${draft.slide.length}${
                        slideTerpilih
                          ? ` · ${infoTipeSlide(slideTerpilih.tipe).label}`
                          : ''
                      }`}
                </span>

                <button
                  type="button"
                  className="studio-icon-btn"
                  disabled={
                    fokusPanel === 'info'
                      ? draft.slide.length === 0
                      : indeksAktif >= draft.slide.length - 1
                  }
                  aria-label="Pratinjau slide berikutnya"
                  data-testid="btn-canvas-next"
                  onClick={() => {
                    mainkanSuara('klik');
                    if (fokusPanel === 'info' && draft.slide.length > 0) {
                      setFokusPanel(0);
                    } else if (indeksAktif < draft.slide.length - 1) {
                      setFokusPanel(indeksAktif + 1);
                    }
                  }}
                >
                  <ChevronRight size={22} strokeWidth={2.75} aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                className="studio-stage-full-btn"
                onClick={handlePratinjauKlik}
              >
                <Maximize2 size={18} strokeWidth={2.5} aria-hidden="true" />
                Tayang Penuh
              </button>
            </div>
          </section>
        )}

        {/* KOLOM 3: INSPEKTOR KONTEKSTUAL (Info Dek atau Form Slide) */}
        <section
          className="editor-inspector studio-inspector"
          aria-label="Formulir editor"
        >
          {galatValidasi.length > 0 && (
            <div className="manager-error-box" role="alert">
              <p className="manager-error-heading">
                Perbaiki {galatValidasi.length} bagian sebelum menyimpan/pratinjau:
              </p>
              <ul className="manager-error-list">
                {galatValidasi.slice(0, 5).map((g, i) => (
                  <li key={i}>
                    <strong>{g.lokasi}:</strong> {g.pesan}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {pesanStatus && (
            <div
              className="manager-status-ok"
              role="status"
              data-testid="editor-status-banner"
            >
              {pesanStatus}
            </div>
          )}

          {fokusPanel === 'info' || !slideTerpilih ? (
            <div className="ed-form-stack">
              <div className="ed-panel-head-row">
                <h2 className="ed-panel-heading">Informasi Pertemuan</h2>
                <p className="ed-panel-submeta">
                  Perubahan tampil langsung pada sampul pembuka Slide 1
                </p>
              </div>

              <label className="ed-field">
                <span className="ed-label">Judul Pertemuan</span>
                <input
                  type="text"
                  className="ed-input"
                  data-testid="input-judul-pertemuan"
                  value={draft.judul}
                  onChange={(e) => {
                    const judulBaru = e.target.value;
                    perbaruiDraft((prev) => {
                      const slidePertama = prev.slide[0];
                      const sinkronSlideJudul =
                        slidePertama &&
                        slidePertama.tipe === 'judul' &&
                        slidePertama.judul === prev.judul;
                      return {
                        ...prev,
                        judul: judulBaru,
                        slide: sinkronSlideJudul
                          ? [
                              {...slidePertama, judul: judulBaru},
                              ...prev.slide.slice(1),
                            ]
                          : prev.slide,
                      };
                    });
                  }}
                />
              </label>

              <div className="ed-field">
                <span className="ed-label">Mata Pelajaran</span>
                <input
                  type="text"
                  className="ed-input"
                  value={draft.mapel}
                  onChange={(e) =>
                    perbaruiDraft((prev) => ({...prev, mapel: e.target.value}))
                  }
                />
                <div className="ed-chip-row">
                  {SARAN_MAPEL.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="ed-chip-btn"
                      data-active={draft.mapel === m ? 'true' : 'false'}
                      onClick={() =>
                        perbaruiDraft((prev) => ({...prev, mapel: m}))
                      }
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ed-row-2">
                <label className="ed-field">
                  <span className="ed-label">Kelas</span>
                  <select
                    className="ed-input"
                    value={draft.kelas}
                    onChange={(e) =>
                      perbaruiDraft((prev) => ({
                        ...prev,
                        kelas: Number(e.target.value) as 7 | 8 | 9,
                      }))
                    }
                  >
                    <option value={7}>Kelas 7</option>
                    <option value={8}>Kelas 8</option>
                    <option value={9}>Kelas 9</option>
                  </select>
                </label>

                <label className="ed-field">
                  <span className="ed-label">Semester</span>
                  <select
                    className="ed-input"
                    value={draft.semester}
                    onChange={(e) =>
                      perbaruiDraft((prev) => ({
                        ...prev,
                        semester: Number(e.target.value) as 1 | 2,
                      }))
                    }
                  >
                    <option value={1}>Semester 1</option>
                    <option value={2}>Semester 2</option>
                  </select>
                </label>
              </div>

              <div className="ed-row-2">
                <label className="ed-field">
                  <span className="ed-label">Bab</span>
                  <input
                    type="number"
                    min={1}
                    className="ed-input t-num"
                    value={draft.bab}
                    onChange={(e) =>
                      perbaruiDraft((prev) => ({
                        ...prev,
                        bab: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                  />
                </label>

                <label className="ed-field">
                  <span className="ed-label">Pertemuan ke-</span>
                  <input
                    type="number"
                    min={1}
                    className="ed-input t-num"
                    value={draft.pertemuan}
                    onChange={(e) =>
                      perbaruiDraft((prev) => ({
                        ...prev,
                        pertemuan: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                  />
                </label>
              </div>

              <label className="ed-field">
                <span className="ed-label">Tujuan Pembelajaran (TP)</span>
                <textarea
                  className="ed-textarea"
                  rows={3}
                  value={draft.tp}
                  onChange={(e) =>
                    perbaruiDraft((prev) => ({...prev, tp: e.target.value}))
                  }
                />
              </label>
            </div>
          ) : (
            <div className="ed-form-stack">
              <div className="ed-panel-head-row">
                <h2 className="ed-panel-heading">
                  Slide {(fokusPanel as number) + 1} ·{' '}
                  {infoTipeSlide(slideTerpilih.tipe).label}
                </h2>
                <p className="ed-panel-submeta">
                  {adalahTipeArena(slideTerpilih.tipe)
                    ? 'Aktivitas Kuis & Permainan (Latihan & Tim)'
                    : 'Slide Materi & Interaktif'}
                </p>
              </div>

              <SlideFormInspector
                slide={slideTerpilih}
                onChange={(slideBaru) => {
                  const idx = fokusPanel as number;
                  perbaruiDraft((prev) => {
                    const daftar = [...prev.slide];
                    daftar[idx] = slideBaru;
                    return {...prev, slide: daftar};
                  });
                }}
              />
            </div>
          )}
        </section>
      </div>

      {/* Dialog Template Alur Pertemuan */}
      <Dialog
        terbuka={dialogTemplate}
        judul="Template Alur Pertemuan"
        lebar="lebar"
        onTutup={() => setDialogTemplate(false)}
      >
        <div className="manager-dialog-body">
          <p className="manager-dialog-lead">
            Pilih kerangka pertemuan siap pakai. Metadata dek (judul, mapel, kelas, TP) tetap dipertahankan, dan Anda selalu bisa menekan <strong>Urungkan</strong> bila ingin kembali.
          </p>
          <div className="studio-template-grid" data-testid="template-picker-grid">
            {KATALOG_TEMPLATE_PERTEMUAN.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="studio-template-card"
                data-testid={`pick-template-${tpl.id}`}
                onClick={() => handleTerapkanTemplate(tpl.id)}
              >
                <div className="studio-template-head">
                  <span className="studio-template-name">{tpl.nama}</span>
                  <span className="studio-template-count t-num">
                    {tpl.jumlahSlide} slide
                  </span>
                </div>
                <p className="studio-template-desc">{tpl.ringkas}</p>
                <p className="studio-template-flow">{tpl.susunanLabel}</p>
              </button>
            ))}
          </div>
        </div>
      </Dialog>

      {/* Dialog Tambah Blok Slide */}
      <Dialog
        terbuka={dialogTambahBlok}
        judul="Tambah Blok Slide"
        lebar="lebar"
        onTutup={() => setDialogTambahBlok(false)}
      >
        <div className="manager-dialog-body">
          <div className="blok-picker-section">
            <h3 className="blok-picker-heading is-materi">
              <BookOpen size={24} strokeWidth={2.75} aria-hidden="true" />
              Blok Presentasi &amp; Interaktif Murni (Mode Materi)
            </h3>
            <div className="blok-picker-grid">
              {KATALOG_BLOK_MATERI.map(({tipe, label, desc, Ikon}) => (
                <button
                  key={tipe}
                  type="button"
                  className="blok-picker-card"
                  data-mode="materi"
                  data-testid={`pick-blok-${tipe}`}
                  onClick={() => handleTambahSlide(tipe)}
                >
                  <Ikon size={28} strokeWidth={2.5} aria-hidden="true" />
                  <span className="blok-picker-label">{label}</span>
                  <span className="blok-picker-desc">{desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="blok-picker-section">
            <h3 className="blok-picker-heading is-arena">
              <Gamepad2 size={24} strokeWidth={2.75} aria-hidden="true" />
              Blok Permainan &amp; Kuis (Mode Arena)
            </h3>
            <div className="blok-picker-grid">
              {KATALOG_BLOK_ARENA.map(({tipe, label, desc, Ikon}) => (
                <button
                  key={tipe}
                  type="button"
                  className="blok-picker-card"
                  data-mode="arena"
                  data-testid={`pick-blok-${tipe}`}
                  onClick={() => handleTambahSlide(tipe)}
                >
                  <Ikon size={28} strokeWidth={2.5} aria-hidden="true" />
                  <span className="blok-picker-label">{label}</span>
                  <span className="blok-picker-desc">{desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Dialog>

      {/* Dialog Tempel Teks Cepat */}
      <Dialog
        terbuka={dialogTempelTeks}
        judul="Tempel Teks Jadi Slide Materi"
        onTutup={() => setDialogTempelTeks(false)}
      >
        <div className="manager-dialog-body">
          <p className="manager-dialog-lead">
            Tempel ringkasan materi Anda di bawah ini. Pisahkan tiap slide dengan satu baris kosong (baris pertama tiap paragraf otomatis menjadi judul slide).
          </p>
          <textarea
            className="ed-textarea"
            rows={7}
            placeholder={'Contoh:\nNorma Agama\nBersumber dari Tuhan Yang Maha Esa melalui kitab suci.\n\nNorma Hukum\nBersumber dari negara dengan sanksi tegas dan tertulis.'}
            value={teksTempel}
            onChange={(e) => setTeksTempel(e.target.value)}
          />
          <div className="impor-actions-row">
            <button
              type="button"
              className="galeri-action-btn is-primary"
              disabled={teksTempel.trim().length === 0}
              onClick={handleKonversiTempelTeks}
            >
              <ClipboardPaste size={26} strokeWidth={2.75} aria-hidden="true" />
              Tambahkan ke Daftar Slide
            </button>
          </div>
        </div>
      </Dialog>

      {/* Dialog Konfirmasi Keluar dengan Perubahan Belum Disimpan */}
      <Dialog
        terbuka={dialogBatalEdit}
        judul="Perubahan Belum Disimpan"
        onTutup={() => setDialogBatalEdit(false)}
        labelTutup="Lanjut Edit"
      >
        <div className="manager-dialog-body">
          <p className="manager-dialog-lead">
            Ada perubahan pada pertemuan ini yang belum disimpan. Ingin menyimpan dulu atau kembali ke Galeri tanpa menyimpan?
          </p>
          <div className="impor-actions-row">
            <button
              type="button"
              className="galeri-action-btn is-primary"
              onClick={async () => {
                setDialogBatalEdit(false);
                await handleSimpanKlik();
              }}
            >
              <Save size={24} aria-hidden="true" />
              Simpan Dulu
            </button>
            <button
              type="button"
              className="galeri-action-btn is-danger-fill"
              onClick={() => {
                mainkanSuara('klik');
                setDialogBatalEdit(false);
                onKembali();
              }}
            >
              Keluar Tanpa Simpan
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
