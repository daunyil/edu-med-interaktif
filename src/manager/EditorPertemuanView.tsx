import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Copy,
  Eye,
  FileText,
  Gamepad2,
  GitBranch,
  Image,
  Layers,
  Link2,
  ListChecks,
  Play,
  Plus,
  RotateCw,
  Save,
  Settings2,
  Trash2,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {mainkanSuara} from '../audio/sfx';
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
import {SlideFormInspector} from './SlideFormInspector';

interface EditorPertemuanViewProps {
  pertemuanAwal: Pertemuan;
  onSimpan: (pertemuan: Pertemuan) => Promise<void> | void;
  onPratinjau: (pertemuan: Pertemuan) => void;
  onKembali: () => void;
}

const KATALOG_BLOK_MATERI: Array<{
  tipe: Slide['tipe'];
  label: string;
  desc: string;
  Ikon: typeof BookOpen;
}> = [
  {tipe: 'judul', label: 'Judul & TP', desc: 'Sampul pembuka + Tujuan Pembelajaran', Ikon: BookOpen},
  {tipe: 'materi', label: 'Materi Teks', desc: 'Fokus teks besar atau teks + gambar', Ikon: FileText},
  {tipe: 'media', label: 'Media Besar', desc: 'Gambar atau video offline ukuran penuh', Ikon: Image},
  {tipe: 'linimasa', label: 'Linimasa', desc: 'Garis waktu kronologis interaktif', Ikon: Clock},
  {tipe: 'eksplorasi', label: 'Eksplorasi Tab', desc: 'Tab berprogres X/N ✓ untuk bahas konsep', Ikon: Layers},
  {tipe: 'ungkap', label: 'Ungkap Kasus', desc: 'Kartu pertanyaan diskusi buka-tutup', Ikon: Eye},
  {tipe: 'kartu_kilat', label: 'Kartu Kilat 3D', desc: 'Flashcard bolak-balik istilah kunci', Ikon: RotateCw},
  {tipe: 'kesimpulan', label: 'Kesimpulan', desc: 'Ringkasan poin + pertanyaan refleksi', Ikon: CheckCircle2},
];

const KATALOG_BLOK_ARENA: Array<{
  tipe: Slide['tipe'];
  label: string;
  desc: string;
  Ikon: typeof ListChecks;
}> = [
  {tipe: 'kuis_pg', label: 'Kuis PG', desc: 'Pilihan ganda antartim, streak, & rebut', Ikon: ListChecks},
  {tipe: 'jodohkan', label: 'Jodohkan', desc: 'Pasangkan kartu (Mode Tim & Latihan)', Ikon: Link2},
  {tipe: 'susun_linimasa', label: 'Susun Linimasa', desc: 'Urutkan kartu peristiwa (Tim & Latihan)', Ikon: GitBranch},
  {tipe: 'podium', label: 'Podium Juara', desc: 'Peringkat juara, konfeti, & 3 penghargaan', Ikon: Award},
];

function labelTipeSingkat(tipe: Slide['tipe']): string {
  const semua = [...KATALOG_BLOK_MATERI, ...KATALOG_BLOK_ARENA];
  return semua.find((x) => x.tipe === tipe)?.label ?? tipe;
}

export function EditorPertemuanView({
  pertemuanAwal,
  onSimpan,
  onPratinjau,
  onKembali,
}: EditorPertemuanViewProps) {
  const [draft, setDraft] = useState<Pertemuan>(() =>
    JSON.parse(JSON.stringify(pertemuanAwal)),
  );
  const [fokusPanel, setFokusPanel] = useState<'info' | number>(
    pertemuanAwal.slide.length > 0 ? 0 : 'info',
  );
  const [adaPerubahan, setAdaPerubahan] = useState(false);
  const [dialogTambahBlok, setDialogTambahBlok] = useState(false);
  const [dialogTempelTeks, setDialogTempelTeks] = useState(false);
  const [dialogBatalEdit, setDialogBatalEdit] = useState(false);
  const [teksTempel, setTeksTempel] = useState('');
  const [galatValidasi, setGalatValidasi] = useState<GalatValidasiPertemuan[]>(
    [],
  );
  const [pesanSimpan, setPesanSimpan] = useState<string | null>(null);

  const ringkasan = useMemo(() => klasifikasiPertemuan(draft), [draft]);

  const perbaruiDraft = (updater: (prev: Pertemuan) => Pertemuan) => {
    setDraft((prev) => updater(prev));
    setAdaPerubahan(true);
    setPesanSimpan(null);
  };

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

  const handlePindahSlide = (indeks: number, arah: -1 | 1) => {
    const tujuan = indeks + arah;
    if (tujuan < 0 || tujuan >= draft.slide.length) {
      return;
    }
    mainkanSuara('klik');
    perbaruiDraft((prev) => ({
      ...prev,
      slide: ubahUrutanSlide(prev.slide, indeks, tujuan),
    }));
    if (fokusPanel === indeks) {
      setFokusPanel(tujuan);
    } else if (fokusPanel === tujuan) {
      setFokusPanel(indeks);
    }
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

  const handleSimpanKlik = async () => {
    const bersih = bersihkanSlideSebelumValidasi(draft);
    const cek = validasiPertemuan(bersih);
    if (!cek.ok) {
      mainkanSuara('salah');
      setGalatValidasi(cek.galat);
      return;
    }
    setGalatValidasi([]);
    setDraft(cek.data);
    await onSimpan(cek.data);
    mainkanSuara('benar');
    setAdaPerubahan(false);
    setPesanSimpan('Pertemuan tersimpan ke Galeri offline.');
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
    onPratinjau(cek.data);
  };

  const slideTerpilih =
    typeof fokusPanel === 'number' ? draft.slide[fokusPanel] ?? null : null;

  return (
    <div className="player-shell editor-shell" data-testid="editor-view">
      <div className="editor-workspace">
        {/* PANEL KIRI: Info + Daftar Blok Slide (susun bebas Presentasi <-> Game) */}
        <aside className="editor-sidebar" aria-label="Susunan blok slide">
          <div className="editor-sidebar-head">
            <button
              type="button"
              className="ed-info-trigger"
              data-active={fokusPanel === 'info' ? 'true' : 'false'}
              data-testid="btn-edit-info"
              onClick={() => {
                mainkanSuara('klik');
                setFokusPanel('info');
              }}
            >
              <Settings2 size={24} strokeWidth={2.5} aria-hidden="true" />
              <div className="ed-info-trigger-text">
                <span className="ed-info-trigger-title">{draft.judul || 'Info Pertemuan'}</span>
                <span className="ed-info-trigger-meta">
                  {draft.mapel} · Kls {draft.kelas} ·{' '}
                  {ringkasan.kategori === 'materi'
                    ? 'Materi Murni'
                    : ringkasan.kategori === 'game'
                      ? 'Arena Game'
                      : 'Campuran'}
                </span>
              </div>
            </button>

            <div className="ed-add-row">
              <button
                type="button"
                className="galeri-action-btn is-primary ed-add-btn"
                data-testid="btn-tambah-blok"
                onClick={() => {
                  mainkanSuara('klik');
                  setDialogTambahBlok(true);
                }}
              >
                <Plus size={24} strokeWidth={3} aria-hidden="true" />
                Tambah Blok
              </button>

              <button
                type="button"
                className="galeri-action-btn ed-paste-btn"
                data-testid="btn-tempel-teks"
                onClick={() => {
                  mainkanSuara('klik');
                  setDialogTempelTeks(true);
                }}
              >
                <ClipboardPaste size={22} strokeWidth={2.5} aria-hidden="true" />
                Tempel Teks
              </button>
            </div>
          </div>

          <div className="ed-block-list" role="list">
            {draft.slide.map((s, idx) => {
              const arena = adalahTipeArena(s.tipe);
              const aktif = fokusPanel === idx;
              return (
                <div
                  key={s.id}
                  role="listitem"
                  className="ed-block-item"
                  data-active={aktif ? 'true' : 'false'}
                  data-mode={arena ? 'arena' : 'materi'}
                  data-testid={`ed-slide-item-${idx}`}
                >
                  <button
                    type="button"
                    className="ed-block-select"
                    onClick={() => {
                      mainkanSuara('klik');
                      setFokusPanel(idx);
                    }}
                  >
                    <span className="ed-block-num t-num">{idx + 1}</span>
                    <span className="ed-block-info">
                      <span className="ed-block-badges">
                        <span
                          className="ed-mode-tag"
                          data-mode={arena ? 'arena' : 'materi'}
                        >
                          {arena ? 'Arena' : 'Materi'}
                        </span>
                        <span className="ed-type-tag">
                          {labelTipeSingkat(s.tipe)}
                        </span>
                      </span>
                      <span className="ed-block-title">{s.judul || '(Tanpa judul)'}</span>
                    </span>
                  </button>

                  <div className="ed-block-controls">
                    <button
                      type="button"
                      className="ed-ctrl-icon"
                      disabled={idx === 0}
                      aria-label={`Pindah slide ${idx + 1} ke atas`}
                      title="Pindah ke atas"
                      data-testid={`btn-naik-${idx}`}
                      onClick={() => handlePindahSlide(idx, -1)}
                    >
                      <ArrowUp size={20} strokeWidth={2.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="ed-ctrl-icon"
                      disabled={idx === draft.slide.length - 1}
                      aria-label={`Pindah slide ${idx + 1} ke bawah`}
                      title="Pindah ke bawah"
                      data-testid={`btn-turun-${idx}`}
                      onClick={() => handlePindahSlide(idx, 1)}
                    >
                      <ArrowDown size={20} strokeWidth={2.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="ed-ctrl-icon"
                      aria-label={`Duplikat slide ${idx + 1}`}
                      title="Duplikat blok"
                      onClick={() => handleDuplikatSlide(idx)}
                    >
                      <Copy size={18} strokeWidth={2.5} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="ed-ctrl-icon is-danger"
                      disabled={draft.slide.length <= 1}
                      aria-label={`Hapus slide ${idx + 1}`}
                      title="Hapus blok"
                      onClick={() => handleHapusSlide(idx)}
                    >
                      <Trash2 size={18} strokeWidth={2.5} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* PANEL KANAN: Formulir Info Pertemuan atau Inspektor Slide */}
        <section className="editor-inspector" aria-label="Formulir editor">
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

          {pesanSimpan && (
            <div className="manager-status-ok" role="status">
              {pesanSimpan}
            </div>
          )}

          {fokusPanel === 'info' || !slideTerpilih ? (
            <div className="ed-form-stack">
              <h2 className="ed-panel-heading">Informasi Pertemuan</h2>

              <label className="ed-field">
                <span className="ed-label">Judul Pertemuan</span>
                <input
                  type="text"
                  className="ed-input"
                  data-testid="input-judul-pertemuan"
                  value={draft.judul}
                  onChange={(e) =>
                    perbaruiDraft((prev) => ({...prev, judul: e.target.value}))
                  }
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

              <div className="ed-row-4">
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
                  {labelTipeSingkat(slideTerpilih.tipe)}
                </h2>
                <span
                  className="ed-mode-tag is-lg"
                  data-mode={
                    adalahTipeArena(slideTerpilih.tipe) ? 'arena' : 'materi'
                  }
                >
                  {adalahTipeArena(slideTerpilih.tipe)
                    ? 'Mode Arena (Game)'
                    : 'Mode Materi (Presentasi)'}
                </span>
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

      {/* Bilah bawah tenang sesuai Keputusan #12 */}
      <nav className="player-dock" aria-label="Kontrol Editor Pertemuan">
        <div className="dock-group">
          <button
            type="button"
            className="dock-btn dock-label-btn"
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
            <ArrowLeft size={26} strokeWidth={2.75} aria-hidden="true" />
            Galeri
          </button>

          <p className="slide-counter t-num">
            {ringkasan.totalSlide} slide ({ringkasan.jumlahMateri} materi ·{' '}
            {ringkasan.jumlahGame} game)
          </p>
        </div>

        <div className="dock-group">
          <button
            type="button"
            className="dock-btn dock-label-btn"
            data-testid="btn-editor-pratinjau"
            onClick={handlePratinjauKlik}
          >
            <Play size={26} strokeWidth={2.75} aria-hidden="true" />
            Pratinjau
          </button>

          <button
            type="button"
            className="dock-btn dock-next-btn"
            data-tone="primary"
            data-testid="btn-editor-simpan"
            onClick={handleSimpanKlik}
          >
            <Save size={26} strokeWidth={2.75} aria-hidden="true" />
            Simpan
          </button>
        </div>
      </nav>

      {/* Dialog Tambah Blok Slide (dipisah tegas: Presentasi Murni vs Permainan Arena) */}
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
