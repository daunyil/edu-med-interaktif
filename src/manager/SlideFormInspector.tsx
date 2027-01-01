import {
  AlignLeft,
  AlertTriangle,
  CheckCircle2,
  Compass,
  ImagePlus,
  ListOrdered,
  MapPin,
  PanelLeft,
  PanelRight,
  Plus,
  Quote,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {useState, type ChangeEvent, type MouseEvent} from 'react';
import {
  BATAS_UKURAN_VIDEO_BYTE,
  estimasiUkuranDataUrl,
  formatUkuranBerkas,
  kompresiGambarLokal,
  ringkasHasilKompresi,
} from '../data/imageCompression';
import {buatIdUnik} from '../data/pertemuanValidation';
import type {IkonPengelana, Slide, TataLetakMateri} from '../data/types';
import {klampKoordinat} from '../slides/hotspotLogic';
import {IkonPengelanaSvg, META_IKON_PENGELANA} from '../slides/SlideHotspot';
import {
  buatMediaDariIlustrasi,
  ILUSTRASI_BAWAAN_OFFLINE,
} from './editorTemplates';

const PILIHAN_TATA_LETAK_MATERI: ReadonlyArray<{
  nilai: TataLetakMateri;
  label: string;
  Ikon: typeof AlignLeft;
}> = [
  {nilai: 'otomatis', label: 'Fokus', Ikon: AlignLeft},
  {nilai: 'poin', label: 'Poin', Ikon: ListOrdered},
  {nilai: 'sorotan', label: 'Sorotan', Ikon: Quote},
  {nilai: 'gambar_kiri', label: 'Img Kiri', Ikon: PanelLeft},
  {nilai: 'gambar_kanan', label: 'Img Kanan', Ikon: PanelRight},
];

interface SlideFormInspectorProps {
  slide: Slide;
  onChange: (slideBaru: Slide) => void;
}

function hitungKata(teks: string): number {
  return teks.trim().split(/\s+/).filter(Boolean).length;
}

function bacaFileKeDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas media.'));
      }
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error('Gagal membaca berkas media.'));
    reader.readAsDataURL(file);
  });
}

export function SlideFormInspector({slide, onChange}: SlideFormInspectorProps) {
  const [sedangKompres, setSedangKompres] = useState(false);
  const [bukaGaleriIlustrasi, setBukaGaleriIlustrasi] = useState(false);
  const [pinHotspotAktif, setPinHotspotAktif] = useState(0);
  const [galatMedia, setGalatMedia] = useState<{
    pesan: string;
    saran: string;
  } | null>(null);
  const [ringkasMediaBySlide, setRingkasMediaBySlide] = useState<
    Record<string, string>
  >({});

  const infoMediaAktif = ringkasMediaBySlide[slide.id] ?? null;

  const handlePilihIlustrasiOffline = (
    idIlustrasi: string,
    target: 'materi' | 'media' | 'hotspot',
  ) => {
    const media = buatMediaDariIlustrasi(idIlustrasi);
    if (!media) {
      return;
    }
    setGalatMedia(null);
    if (target === 'materi' && slide.tipe === 'materi') {
      const tataLetakSekarang = slide.tataLetak ?? 'otomatis';
      onChange({
        ...slide,
        gambar: media,
        tataLetak:
          tataLetakSekarang === 'fokus' || tataLetakSekarang === 'sorotan'
            ? 'gambar_kanan'
            : tataLetakSekarang,
      });
    } else if (target === 'media' && slide.tipe === 'media') {
      onChange({
        ...slide,
        media,
      });
    } else if (target === 'hotspot' && slide.tipe === 'hotspot') {
      onChange({
        ...slide,
        gambar: media,
      });
    }
    setRingkasMediaBySlide((prev) => ({
      ...prev,
      [slide.id]: 'Ilustrasi vektor bawaan · 100% offline',
    }));
    setBukaGaleriIlustrasi(false);
  };

  const handleUploadGambar = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'materi' | 'media' | 'hotspot',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }

    setGalatMedia(null);
    const adalahVideo = file.type.startsWith('video/');

    if (adalahVideo) {
      if (target !== 'media' || slide.tipe !== 'media') {
        setGalatMedia({
          pesan: 'Tipe slide ini hanya mendukung berkas gambar.',
          saran: 'Pilih gambar JPG, PNG, WebP, atau SVG, atau gunakan tipe slide Media Besar untuk video.',
        });
        return;
      }
      if (file.size > BATAS_UKURAN_VIDEO_BYTE) {
        setGalatMedia({
          pesan: `Ukuran video melebihi batas 15 MB (${formatUkuranBerkas(file.size)}).`,
          saran: 'Kompres video terlebih dahulu agar penyimpanan offline tetap ringan.',
        });
        return;
      }
      setSedangKompres(true);
      try {
        const dataUrl = await bacaFileKeDataUrl(file);
        onChange({
          ...slide,
          media: {
            jenis: 'video',
            data: dataUrl,
            alt: slide.media.alt || slide.judul,
          },
        });
        setRingkasMediaBySlide((prev) => ({
          ...prev,
          [slide.id]: `Video offline · ${formatUkuranBerkas(file.size)}`,
        }));
      } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        setGalatMedia({
          pesan: `Video gagal dimuat (${detail}).`,
          saran: 'Pilih berkas video MP4/WebM lain yang tersedia di perangkat.',
        });
      } finally {
        setSedangKompres(false);
      }
      return;
    }

    setSedangKompres(true);
    try {
      const hasil = await kompresiGambarLokal(file);
      if (!hasil.ok) {
        setGalatMedia({pesan: hasil.pesan, saran: hasil.saran});
        return;
      }

      if (target === 'materi' && slide.tipe === 'materi') {
        onChange({
          ...slide,
          gambar: {
            jenis: 'gambar',
            data: hasil.dataUrl,
            alt: slide.gambar?.alt || slide.judul,
          },
        });
      } else if (target === 'media' && slide.tipe === 'media') {
        onChange({
          ...slide,
          media: {
            jenis: 'gambar',
            data: hasil.dataUrl,
            alt: slide.media.alt || slide.judul,
          },
        });
      } else if (target === 'hotspot' && slide.tipe === 'hotspot') {
        onChange({
          ...slide,
          gambar: {
            jenis: 'gambar',
            data: hasil.dataUrl,
            alt: slide.gambar.alt || slide.judul,
          },
        });
      }

      setRingkasMediaBySlide((prev) => ({
        ...prev,
        [slide.id]: ringkasHasilKompresi(hasil.info),
      }));
    } finally {
      setSedangKompres(false);
    }
  };

  return (
    <div className="ed-form-stack">
      <label className="ed-field">
        <span className="ed-label">Judul Slide</span>
        <input
          type="text"
          className="ed-input"
          data-testid="input-judul-slide"
          value={slide.judul}
          onChange={(e) => onChange({...slide, judul: e.target.value})}
        />
      </label>

      {/* 1. JUDUL */}
      {slide.tipe === 'judul' && (
        <label className="ed-field">
          <span className="ed-label">Subjudul Pembuka (opsional)</span>
          <input
            type="text"
            className="ed-input"
            value={slide.subjudul ?? ''}
            placeholder="Mis. Pendidikan Pancasila · Kelas 7 · Bab 1"
            onChange={(e) => onChange({...slide, subjudul: e.target.value})}
          />
        </label>
      )}

      {/* 2. MATERI */}
      {slide.tipe === 'materi' && (
        <>
          <div className="ed-field">
            <span className="ed-label">Tata Letak Slide</span>
            <div
              className="ed-layout-picker"
              role="group"
              aria-label="Pilih tata letak slide materi"
              data-testid="materi-layout-picker"
            >
              {PILIHAN_TATA_LETAK_MATERI.map(({nilai, label, Ikon}) => {
                const aktif = (slide.tataLetak ?? 'otomatis') === nilai;
                return (
                  <button
                    key={nilai}
                    type="button"
                    className="ed-layout-btn"
                    data-active={aktif ? 'true' : 'false'}
                    data-testid={`btn-layout-${nilai}`}
                    aria-pressed={aktif}
                    onClick={() =>
                      onChange({
                        ...slide,
                        tataLetak: nilai,
                      })
                    }
                  >
                    <Ikon size={18} strokeWidth={2.5} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="ed-field">
            <span className="ed-label-row">
              <span className="ed-label">
                {slide.tataLetak === 'poin'
                  ? 'Daftar Poin (satu baris = satu poin)'
                  : 'Isi Materi Singkat'}
              </span>
              <span
                className="ed-word-count t-num"
                data-over={hitungKata(slide.isi) > 45 ? 'true' : 'false'}
              >
                {hitungKata(slide.isi)} kata (saran ≤ 40 kata)
              </span>
            </span>
            <textarea
              className="ed-textarea"
              rows={4}
              data-testid="textarea-isi-materi"
              value={slide.isi}
              onChange={(e) => onChange({...slide, isi: e.target.value})}
            />
          </label>

          <label className="ed-field">
            <span className="ed-label">Catatan Sorotan / Pemantik (opsional)</span>
            <input
              type="text"
              className="ed-input"
              placeholder="Mis. Ajak siswa memberi contoh nyata di sekitar sekolah"
              data-testid="input-catatan-sorotan"
              value={slide.catatanSorotan ?? ''}
              onChange={(e) =>
                onChange({
                  ...slide,
                  catatanSorotan: e.target.value || undefined,
                })
              }
            />
          </label>

          <div className="ed-subbox">
            <div className="ed-subbox-head">
              <div>
                <span className="ed-label">Ilustrasi Pendamping (opsional)</span>
                <p className="ed-sub-caption">
                  Unggah foto lokal (kompresi otomatis) atau pilih ilustrasi vektor bawaan.
                </p>
              </div>
              <div className="ed-inline-btns">
                <label
                  className="ed-mini-btn"
                  aria-disabled={sedangKompres}
                >
                  <ImagePlus size={18} strokeWidth={2.5} aria-hidden="true" />
                  {sedangKompres
                    ? 'Mengompresi...'
                    : slide.gambar
                      ? 'Ganti Foto'
                      : 'Unggah Foto'}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={sedangKompres}
                    data-testid="input-upload-gambar-materi"
                    onChange={(e) => void handleUploadGambar(e, 'materi')}
                  />
                </label>
                <button
                  type="button"
                  className="ed-mini-btn"
                  data-active={bukaGaleriIlustrasi ? 'true' : 'false'}
                  data-testid="btn-toggle-ilustrasi-bawaan"
                  onClick={() => setBukaGaleriIlustrasi((v) => !v)}
                >
                  <Sparkles size={18} strokeWidth={2.5} aria-hidden="true" />
                  Ilustrasi
                </button>
                {slide.gambar && (
                  <button
                    type="button"
                    className="ed-mini-btn is-danger"
                    onClick={() => {
                      const {gambar: _g, ...tanpaGambar} = slide;
                      setGalatMedia(null);
                      onChange(tanpaGambar);
                    }}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                    Hapus
                  </button>
                )}
              </div>
            </div>

            {bukaGaleriIlustrasi && (
              <div
                className="ed-ilustrasi-grid"
                role="group"
                aria-label="Galeri ilustrasi vektor bawaan offline"
                data-testid="galeri-ilustrasi-bawaan"
              >
                {ILUSTRASI_BAWAAN_OFFLINE.map((il) => (
                  <button
                    key={il.id}
                    type="button"
                    className="ed-ilustrasi-item"
                    data-testid={`pick-ilustrasi-${il.id}`}
                    onClick={() => handlePilihIlustrasiOffline(il.id, 'materi')}
                  >
                    <img
                      src={il.dataUrl}
                      alt={il.alt}
                      className="ed-ilustrasi-thumb"
                    />
                    <span className="ed-ilustrasi-label">{il.label}</span>
                  </button>
                ))}
              </div>
            )}

            {galatMedia && (
              <div
                className="ed-media-error"
                role="alert"
                data-testid="media-upload-error"
              >
                <AlertTriangle size={20} strokeWidth={2.5} aria-hidden="true" />
                <span>
                  <strong>{galatMedia.pesan}</strong> {galatMedia.saran}
                </span>
              </div>
            )}

            {slide.gambar ? (
              <div className="ed-media-preview-row">
                <img
                  src={slide.gambar.data}
                  alt={slide.gambar.alt}
                  className="ed-media-thumb"
                  data-testid="preview-gambar-materi"
                />
                <div className="ed-media-meta-col">
                  <p
                    className="ed-media-summary"
                    data-testid="media-compression-summary"
                  >
                    <CheckCircle2 size={18} strokeWidth={2.5} aria-hidden="true" />
                    {infoMediaAktif ??
                      `Gambar offline · ${formatUkuranBerkas(estimasiUkuranDataUrl(slide.gambar.data))}`}
                  </p>
                  <label className="ed-field ed-field-grow">
                    <span className="ed-label-sm">Keterangan gambar (alt)</span>
                    <input
                      type="text"
                      className="ed-input"
                      value={slide.gambar.alt}
                      onChange={(e) =>
                        onChange({
                          ...slide,
                          gambar: {...slide.gambar!, alt: e.target.value},
                        })
                      }
                    />
                  </label>
                </div>
              </div>
            ) : (
              <p className="ed-hint">
                Tanpa gambar: teks tampil fokus selebar layar. Tambahkan foto atau ilustrasi bawaan untuk tata letak 2 kolom.
              </p>
            )}
          </div>
        </>
      )}

      {/* 3. MEDIA */}
      {slide.tipe === 'media' && (
        <div className="ed-subbox">
          <div className="ed-subbox-head">
            <div>
              <span className="ed-label">Berkas Gambar / Video Offline</span>
              <p className="ed-sub-caption">
                Gambar otomatis disesuaikan hingga maks 1600×1200 px; video maks 15 MB.
              </p>
            </div>
            <div className="ed-inline-btns">
              <label className="ed-mini-btn" aria-disabled={sedangKompres}>
                <ImagePlus size={18} strokeWidth={2.5} aria-hidden="true" />
                {sedangKompres
                  ? 'Memproses...'
                  : slide.media.data
                    ? 'Ganti Media'
                    : 'Unggah Media'}
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="sr-only"
                  disabled={sedangKompres}
                  data-testid="input-upload-gambar-media"
                  onChange={(e) => void handleUploadGambar(e, 'media')}
                />
              </label>
              <button
                type="button"
                className="ed-mini-btn"
                data-active={bukaGaleriIlustrasi ? 'true' : 'false'}
                data-testid="btn-toggle-ilustrasi-media"
                onClick={() => setBukaGaleriIlustrasi((v) => !v)}
              >
                <Sparkles size={18} strokeWidth={2.5} aria-hidden="true" />
                Ilustrasi
              </button>
            </div>
          </div>

          {bukaGaleriIlustrasi && (
            <div
              className="ed-ilustrasi-grid"
              role="group"
              aria-label="Galeri ilustrasi vektor bawaan offline"
              data-testid="galeri-ilustrasi-media"
            >
              {ILUSTRASI_BAWAAN_OFFLINE.map((il) => (
                <button
                  key={il.id}
                  type="button"
                  className="ed-ilustrasi-item"
                  data-testid={`pick-ilustrasi-media-${il.id}`}
                  onClick={() => handlePilihIlustrasiOffline(il.id, 'media')}
                >
                  <img
                    src={il.dataUrl}
                    alt={il.alt}
                    className="ed-ilustrasi-thumb"
                  />
                  <span className="ed-ilustrasi-label">{il.label}</span>
                </button>
              ))}
            </div>
          )}

          {galatMedia && (
            <div
              className="ed-media-error"
              role="alert"
              data-testid="media-upload-error"
            >
              <AlertTriangle size={20} strokeWidth={2.5} aria-hidden="true" />
              <span>
                <strong>{galatMedia.pesan}</strong> {galatMedia.saran}
              </span>
            </div>
          )}

          {slide.media.data ? (
            <div className="ed-media-preview-row">
              {slide.media.jenis === 'gambar' ? (
                <img
                  src={slide.media.data}
                  alt={slide.media.alt}
                  className="ed-media-thumb"
                  data-testid="preview-gambar-media"
                />
              ) : (
                <span className="ed-hint">Video offline siap ditayangkan</span>
              )}
              <div className="ed-media-meta-col">
                <p
                  className="ed-media-summary"
                  data-testid="media-compression-summary"
                >
                  <CheckCircle2 size={18} strokeWidth={2.5} aria-hidden="true" />
                  {infoMediaAktif ??
                    `${slide.media.jenis === 'video' ? 'Video' : 'Gambar'} offline · ${formatUkuranBerkas(estimasiUkuranDataUrl(slide.media.data))}`}
                </p>
                <label className="ed-field">
                  <span className="ed-label-sm">Keterangan / Sumber Media</span>
                  <input
                    type="text"
                    className="ed-input"
                    value={slide.media.alt}
                    onChange={(e) =>
                      onChange({
                        ...slide,
                        media: {...slide.media, alt: e.target.value},
                      })
                    }
                  />
                </label>
              </div>
            </div>
          ) : (
            <>
              <p className="ed-hint">Belum ada gambar/video dipilih.</p>
              <label className="ed-field">
                <span className="ed-label-sm">Keterangan / Sumber Media</span>
                <input
                  type="text"
                  className="ed-input"
                  value={slide.media.alt}
                  onChange={(e) =>
                    onChange({
                      ...slide,
                      media: {...slide.media, alt: e.target.value},
                    })
                  }
                />
              </label>
            </>
          )}
        </div>
      )}

      {/* 4. LINIMASA MATERI */}
      {slide.tipe === 'linimasa' && (
        <div className="ed-subbox">
          <div className="ed-subbox-head">
            <span className="ed-label">Titik Peristiwa ({slide.titik.length})</span>
            <button
              type="button"
              className="ed-mini-btn"
              onClick={() =>
                onChange({
                  ...slide,
                  titik: [
                    ...slide.titik,
                    {
                      urutan: slide.titik.length + 1,
                      label: `Tahap ${slide.titik.length + 1}`,
                      keterangan: '',
                    },
                  ],
                })
              }
            >
              <Plus size={18} aria-hidden="true" />
              Tambah Titik
            </button>
          </div>
          {slide.titik.map((t, idx) => (
            <div key={idx} className="ed-item-card">
              <div className="ed-row-2">
                <input
                  type="text"
                  className="ed-input"
                  aria-label={`Label titik ${idx + 1}`}
                  placeholder="Tanggal / Label"
                  value={t.label}
                  onChange={(e) => {
                    const baru = [...slide.titik];
                    baru[idx] = {...t, urutan: idx + 1, label: e.target.value};
                    onChange({...slide, titik: baru});
                  }}
                />
                <input
                  type="text"
                  className="ed-input"
                  aria-label={`Keterangan titik ${idx + 1}`}
                  placeholder="Keterangan peristiwa"
                  value={t.keterangan}
                  onChange={(e) => {
                    const baru = [...slide.titik];
                    baru[idx] = {
                      ...t,
                      urutan: idx + 1,
                      keterangan: e.target.value,
                    };
                    onChange({...slide, titik: baru});
                  }}
                />
                {slide.titik.length > 2 && (
                  <button
                    type="button"
                    className="ed-icon-del"
                    aria-label={`Hapus titik ${idx + 1}`}
                    onClick={() => {
                      const sisa = slide.titik
                        .filter((_, i) => i !== idx)
                        .map((item, i) => ({...item, urutan: i + 1}));
                      onChange({...slide, titik: sisa});
                    }}
                  >
                    <Trash2 size={20} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. EKSPLORASI BERTAB */}
      {slide.tipe === 'eksplorasi' && (
        <>
          <label className="ed-field">
            <span className="ed-label">Subjudul / Petunjuk (opsional)</span>
            <input
              type="text"
              className="ed-input"
              value={slide.subjudul ?? ''}
              onChange={(e) => onChange({...slide, subjudul: e.target.value})}
            />
          </label>
          <div className="ed-subbox">
            <div className="ed-subbox-head">
              <span className="ed-label">Tab Eksplorasi ({slide.tab.length}/5)</span>
              <button
                type="button"
                className="ed-mini-btn"
                disabled={slide.tab.length >= 5}
                onClick={() =>
                  onChange({
                    ...slide,
                    tab: [
                      ...slide.tab,
                      {
                        id: buatIdUnik('tab'),
                        label: `Bagian ${slide.tab.length + 1}`,
                        judulKonten: 'Judul Bagian',
                        ringkasan: 'Ringkasan singkat.',
                        poin: ['Poin utama.'],
                      },
                    ],
                  })
                }
              >
                <Plus size={18} aria-hidden="true" />
                Tambah Tab
              </button>
            </div>
            {slide.tab.map((tab, ti) => (
              <div key={tab.id} className="ed-item-card">
                <div className="ed-subbox-head">
                  <span className="ed-label-sm">Tab {ti + 1}</span>
                  {slide.tab.length > 2 && (
                    <button
                      type="button"
                      className="ed-icon-del"
                      aria-label={`Hapus tab ${ti + 1}`}
                      onClick={() =>
                        onChange({
                          ...slide,
                          tab: slide.tab.filter((_, i) => i !== ti),
                        })
                      }
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="ed-row-2">
                  <input
                    type="text"
                    className="ed-input"
                    placeholder="Label tombol tab"
                    value={tab.label}
                    onChange={(e) => {
                      const baru = [...slide.tab];
                      baru[ti] = {...tab, label: e.target.value};
                      onChange({...slide, tab: baru});
                    }}
                  />
                  <input
                    type="text"
                    className="ed-input"
                    placeholder="Judul konten di dalam tab"
                    value={tab.judulKonten}
                    onChange={(e) => {
                      const baru = [...slide.tab];
                      baru[ti] = {...tab, judulKonten: e.target.value};
                      onChange({...slide, tab: baru});
                    }}
                  />
                </div>
                <input
                  type="text"
                  className="ed-input"
                  placeholder="Ringkasan satu kalimat"
                  value={tab.ringkasan}
                  onChange={(e) => {
                    const baru = [...slide.tab];
                    baru[ti] = {...tab, ringkasan: e.target.value};
                    onChange({...slide, tab: baru});
                  }}
                />
                <textarea
                  className="ed-textarea"
                  rows={3}
                  placeholder="Poin-poin (satu baris = satu poin)"
                  value={tab.poin.join('\n')}
                  onChange={(e) => {
                    const baru = [...slide.tab];
                    baru[ti] = {
                      ...tab,
                      poin: e.target.value.split('\n'),
                    };
                    onChange({...slide, tab: baru});
                  }}
                />
                <input
                  type="text"
                  className="ed-input"
                  placeholder="Kotak sorotan penting (opsional)"
                  value={tab.sorotan ?? ''}
                  onChange={(e) => {
                    const baru = [...slide.tab];
                    baru[ti] = {...tab, sorotan: e.target.value || undefined};
                    onChange({...slide, tab: baru});
                  }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {/* 6. UNGKAP KASUS */}
      {slide.tipe === 'ungkap' && (
        <>
          <label className="ed-field">
            <span className="ed-label">Konteks / Instruksi Diskusi (opsional)</span>
            <input
              type="text"
              className="ed-input"
              value={slide.konteks ?? ''}
              onChange={(e) => onChange({...slide, konteks: e.target.value})}
            />
          </label>
          <div className="ed-subbox">
            <div className="ed-subbox-head">
              <span className="ed-label">Kartu Kasus ({slide.item.length}/4)</span>
              <button
                type="button"
                className="ed-mini-btn"
                disabled={slide.item.length >= 4}
                onClick={() =>
                  onChange({
                    ...slide,
                    item: [
                      ...slide.item,
                      {
                        id: buatIdUnik('uk'),
                        labelKartu: `Kasus ${slide.item.length + 1}`,
                        pertanyaan: '',
                        jawaban: '',
                      },
                    ],
                  })
                }
              >
                <Plus size={18} aria-hidden="true" />
                Tambah Kartu
              </button>
            </div>
            {slide.item.map((it, ii) => (
              <div key={it.id} className="ed-item-card">
                <div className="ed-subbox-head">
                  <input
                    type="text"
                    className="ed-input"
                    placeholder="Label kartu (mis. Sila Pertama)"
                    value={it.labelKartu ?? ''}
                    onChange={(e) => {
                      const baru = [...slide.item];
                      baru[ii] = {...it, labelKartu: e.target.value};
                      onChange({...slide, item: baru});
                    }}
                  />
                  {slide.item.length > 2 && (
                    <button
                      type="button"
                      className="ed-icon-del"
                      aria-label={`Hapus kartu kasus ${ii + 1}`}
                      onClick={() =>
                        onChange({
                          ...slide,
                          item: slide.item.filter((_, i) => i !== ii),
                        })
                      }
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <textarea
                  className="ed-textarea"
                  rows={2}
                  placeholder="Pertanyaan / kasus pemantik"
                  value={it.pertanyaan}
                  onChange={(e) => {
                    const baru = [...slide.item];
                    baru[ii] = {...it, pertanyaan: e.target.value};
                    onChange({...slide, item: baru});
                  }}
                />
                <textarea
                  className="ed-textarea"
                  rows={2}
                  placeholder="Jawaban yang terungkap saat diketuk"
                  value={it.jawaban}
                  onChange={(e) => {
                    const baru = [...slide.item];
                    baru[ii] = {...it, jawaban: e.target.value};
                    onChange({...slide, item: baru});
                  }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {/* 7. KARTU KILAT */}
      {slide.tipe === 'kartu_kilat' && (
        <>
          <label className="ed-field">
            <span className="ed-label">Subjudul (opsional)</span>
            <input
              type="text"
              className="ed-input"
              value={slide.subjudul ?? ''}
              onChange={(e) => onChange({...slide, subjudul: e.target.value})}
            />
          </label>
          <div className="ed-subbox">
            <div className="ed-subbox-head">
              <span className="ed-label">Daftar Kartu Kilat ({slide.kartu.length})</span>
              <button
                type="button"
                className="ed-mini-btn"
                onClick={() =>
                  onChange({
                    ...slide,
                    kartu: [
                      ...slide.kartu,
                      {
                        id: buatIdUnik('kk'),
                        labelDepan: 'Istilah',
                        depan: '',
                        labelBelakang: 'Penjelasan',
                        belakang: '',
                      },
                    ],
                  })
                }
              >
                <Plus size={18} aria-hidden="true" />
                Tambah Kartu
              </button>
            </div>
            {slide.kartu.map((k, ki) => (
              <div key={k.id} className="ed-item-card">
                <div className="ed-subbox-head">
                  <span className="ed-label-sm">Kartu {ki + 1}</span>
                  {slide.kartu.length > 1 && (
                    <button
                      type="button"
                      className="ed-icon-del"
                      aria-label={`Hapus kartu ${ki + 1}`}
                      onClick={() =>
                        onChange({
                          ...slide,
                          kartu: slide.kartu.filter((_, i) => i !== ki),
                        })
                      }
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="ed-row-2">
                  <input
                    type="text"
                    className="ed-input"
                    placeholder="Sisi depan (Istilah / Pertanyaan)"
                    value={k.depan}
                    onChange={(e) => {
                      const baru = [...slide.kartu];
                      baru[ki] = {...k, depan: e.target.value};
                      onChange({...slide, kartu: baru});
                    }}
                  />
                  <input
                    type="text"
                    className="ed-input"
                    placeholder="Label depan (opsional)"
                    value={k.labelDepan ?? ''}
                    onChange={(e) => {
                      const baru = [...slide.kartu];
                      baru[ki] = {...k, labelDepan: e.target.value};
                      onChange({...slide, kartu: baru});
                    }}
                  />
                </div>
                <textarea
                  className="ed-textarea"
                  rows={2}
                  placeholder="Sisi belakang (Penjelasan)"
                  value={k.belakang}
                  onChange={(e) => {
                    const baru = [...slide.kartu];
                    baru[ki] = {...k, belakang: e.target.value};
                    onChange({...slide, kartu: baru});
                  }}
                />
                <input
                  type="text"
                  className="ed-input"
                  placeholder="Contoh singkat (opsional)"
                  value={k.contoh ?? ''}
                  onChange={(e) => {
                    const baru = [...slide.kartu];
                    baru[ki] = {...k, contoh: e.target.value || undefined};
                    onChange({...slide, kartu: baru});
                  }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {/* 7B. HOTSPOT 2-MODE (LABEL DIAGRAM & PETA PERJALANAN) */}
      {slide.tipe === 'hotspot' && (() => {
        const indeksPinAman =
          slide.titik.length > 0
            ? Math.min(pinHotspotAktif, slide.titik.length - 1)
            : 0;
        const pinTerpilih = slide.titik[indeksPinAman];

        const handleKlikKanvasHotspot = (e: MouseEvent<HTMLDivElement>) => {
          if (!pinTerpilih) {
            return;
          }
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) {
            return;
          }
          const x = klampKoordinat(((e.clientX - rect.left) / rect.width) * 100);
          const y = klampKoordinat(((e.clientY - rect.top) / rect.height) * 100);
          const titikBaru = [...slide.titik];
          titikBaru[indeksPinAman] = {...pinTerpilih, x, y};
          onChange({...slide, titik: titikBaru});
        };

        return (
          <>
            <label className="ed-field">
              <span className="ed-label">Subjudul / Petunjuk (opsional)</span>
              <input
                type="text"
                className="ed-input"
                value={slide.subjudul ?? ''}
                onChange={(e) =>
                  onChange({...slide, subjudul: e.target.value || undefined})
                }
              />
            </label>

            <div className="ed-field">
              <span className="ed-label">Mode Hotspot</span>
              <div
                className="ed-hotspot-mode-row"
                role="group"
                aria-label="Pilih mode hotspot"
              >
                <button
                  type="button"
                  className="ed-layout-btn"
                  data-active={slide.mode === 'label' ? 'true' : 'false'}
                  data-testid="btn-hotspot-mode-label"
                  onClick={() => onChange({...slide, mode: 'label'})}
                >
                  <MapPin size={18} strokeWidth={2.5} aria-hidden="true" />
                  <span>Label Diagram</span>
                </button>
                <button
                  type="button"
                  className="ed-layout-btn"
                  data-active={slide.mode === 'perjalanan' ? 'true' : 'false'}
                  data-testid="btn-hotspot-mode-perjalanan"
                  onClick={() =>
                    onChange({
                      ...slide,
                      mode: 'perjalanan',
                      ikonPengelana: slide.ikonPengelana ?? 'pesawat',
                    })
                  }
                >
                  <Compass size={18} strokeWidth={2.5} aria-hidden="true" />
                  <span>Peta Perjalanan</span>
                </button>
              </div>
            </div>

            {slide.mode === 'perjalanan' && (
              <div className="ed-field">
                <span className="ed-label">Ikon Penjelajah (5 pilihan)</span>
                <div
                  className="ed-traveler-picker"
                  role="group"
                  aria-label="Pilih ikon penjelajah hotspot"
                  data-testid="hotspot-icon-picker"
                >
                  {META_IKON_PENGELANA.map((item) => {
                    const aktif =
                      (slide.ikonPengelana ?? 'pesawat') === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="ed-traveler-btn"
                        data-active={aktif ? 'true' : 'false'}
                        data-testid={`pick-traveler-${item.id}`}
                        aria-pressed={aktif}
                        onClick={() =>
                          onChange({
                            ...slide,
                            ikonPengelana: item.id as IkonPengelana,
                          })
                        }
                      >
                        <IkonPengelanaSvg ikon={item.id} ukuran={26} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="ed-subbox">
              <div className="ed-subbox-head">
                <div>
                  <span className="ed-label">
                    Gambar Latar &amp; Penempatan Pin
                  </span>
                  <p className="ed-sub-caption">
                    Klik langsung di atas gambar untuk memindahkan Titik #
                    {indeksPinAman + 1}.
                  </p>
                </div>
                <div className="ed-inline-btns">
                  <label className="ed-mini-btn" aria-disabled={sedangKompres}>
                    <ImagePlus size={18} strokeWidth={2.5} aria-hidden="true" />
                    {sedangKompres ? 'Memproses...' : 'Unggah'}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={sedangKompres}
                      data-testid="input-upload-gambar-hotspot"
                      onChange={(e) => void handleUploadGambar(e, 'hotspot')}
                    />
                  </label>
                  <button
                    type="button"
                    className="ed-mini-btn"
                    data-active={bukaGaleriIlustrasi ? 'true' : 'false'}
                    data-testid="btn-toggle-ilustrasi-hotspot"
                    onClick={() => setBukaGaleriIlustrasi((v) => !v)}
                  >
                    <Sparkles size={18} strokeWidth={2.5} aria-hidden="true" />
                    Ilustrasi
                  </button>
                </div>
              </div>

              {bukaGaleriIlustrasi && (
                <div
                  className="ed-ilustrasi-grid"
                  role="group"
                  aria-label="Galeri ilustrasi bawaan offline untuk Hotspot"
                >
                  {ILUSTRASI_BAWAAN_OFFLINE.map((il) => (
                    <button
                      key={il.id}
                      type="button"
                      className="ed-ilustrasi-item"
                      onClick={() => handlePilihIlustrasiOffline(il.id, 'hotspot')}
                    >
                      <img
                        src={il.dataUrl}
                        alt={il.alt}
                        className="ed-ilustrasi-thumb"
                      />
                      <span className="ed-ilustrasi-label">{il.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {galatMedia && (
                <div className="ed-media-error" role="alert">
                  <AlertTriangle size={20} strokeWidth={2.5} aria-hidden="true" />
                  <span>
                    <strong>{galatMedia.pesan}</strong> {galatMedia.saran}
                  </span>
                </div>
              )}

              {/* Kanvas Interaktif Klik-untuk-Taruh Pin */}
              <div
                className="ed-hotspot-canvas"
                data-testid="ed-hotspot-canvas"
                role="application"
                aria-label={`Klik di gambar untuk memindahkan posisi Titik ${indeksPinAman + 1}`}
                onClick={handleKlikKanvasHotspot}
              >
                {slide.gambar.data ? (
                  <img
                    src={slide.gambar.data}
                    alt={slide.gambar.alt || slide.judul}
                    className="ed-hotspot-img"
                    draggable={false}
                  />
                ) : (
                  <span className="ed-hint">Belum ada gambar latar.</span>
                )}

                {slide.mode === 'perjalanan' && slide.titik.length >= 2 && (
                  <svg
                    className="ed-hotspot-route"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <polyline
                      points={slide.titik.map((t) => `${t.x},${t.y}`).join(' ')}
                    />
                  </svg>
                )}

                {slide.titik.map((pt, idx) => (
                  <button
                    key={pt.id || idx}
                    type="button"
                    className="ed-hotspot-pin t-num"
                    data-active={idx === indeksPinAman ? 'true' : 'false'}
                    data-testid={`ed-hotspot-pin-${idx}`}
                    style={{left: `${pt.x}%`, top: `${pt.y}%`}}
                    aria-label={`Pilih titik ${idx + 1}: ${pt.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPinHotspotAktif(idx);
                    }}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="ed-subbox">
              <div className="ed-subbox-head">
                <span className="ed-label">
                  Daftar Titik ({slide.titik.length}/7)
                </span>
                <button
                  type="button"
                  className="ed-mini-btn"
                  disabled={slide.titik.length >= 7}
                  data-testid="btn-tambah-titik-hotspot"
                  onClick={() => {
                    const urutan = slide.titik.length + 1;
                    const titikBaru = [
                      ...slide.titik,
                      {
                        id: buatIdUnik('ht'),
                        label: `Titik ${urutan}`,
                        sublabel: `Tahap ${urutan}`,
                        keterangan: 'Tuliskan penjelasan titik ini.',
                        x: klampKoordinat(18 + urutan * 10),
                        y: klampKoordinat(35 + (urutan % 3) * 16),
                      },
                    ];
                    onChange({...slide, titik: titikBaru});
                    setPinHotspotAktif(titikBaru.length - 1);
                  }}
                >
                  <Plus size={18} aria-hidden="true" />
                  Tambah Titik
                </button>
              </div>

              {slide.titik.map((pt, idx) => {
                const aktif = idx === indeksPinAman;
                return (
                  <div
                    key={pt.id || idx}
                    className="ed-item-card ed-hotspot-item"
                    data-active={aktif ? 'true' : 'false'}
                    onClick={() => setPinHotspotAktif(idx)}
                  >
                    <div className="ed-subbox-head">
                      <span className="ed-label-sm t-num">
                        Titik {idx + 1} · ({Math.round(pt.x)}%, {Math.round(pt.y)}%)
                      </span>
                      {slide.titik.length > 2 && (
                        <button
                          type="button"
                          className="ed-icon-del"
                          aria-label={`Hapus titik ${idx + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            const sisa = slide.titik.filter((_, i) => i !== idx);
                            onChange({...slide, titik: sisa});
                            setPinHotspotAktif((prev) =>
                              Math.max(0, Math.min(prev, sisa.length - 1)),
                            );
                          }}
                        >
                          <Trash2 size={18} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div className="ed-row-2">
                      <input
                        type="text"
                        className="ed-input"
                        placeholder="Nama titik / lokasi"
                        value={pt.label}
                        onChange={(e) => {
                          const baru = [...slide.titik];
                          baru[idx] = {...pt, label: e.target.value};
                          onChange({...slide, titik: baru});
                        }}
                      />
                      <input
                        type="text"
                        className="ed-input"
                        placeholder="Sublabel (mis. 29 Mei 1945)"
                        value={pt.sublabel ?? ''}
                        onChange={(e) => {
                          const baru = [...slide.titik];
                          baru[idx] = {
                            ...pt,
                            sublabel: e.target.value || undefined,
                          };
                          onChange({...slide, titik: baru});
                        }}
                      />
                    </div>
                    <textarea
                      className="ed-textarea"
                      rows={2}
                      placeholder="Penjelasan singkat titik ini"
                      value={pt.keterangan}
                      onChange={(e) => {
                        const baru = [...slide.titik];
                        baru[idx] = {...pt, keterangan: e.target.value};
                        onChange({...slide, titik: baru});
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </>
        );
      })()}

      {/* 8. KUIS PG */}
      {slide.tipe === 'kuis_pg' && (
        <div className="ed-subbox">
          <div className="ed-subbox-head">
            <span className="ed-label">Daftar Soal PG ({slide.soal.length})</span>
            <button
              type="button"
              className="ed-mini-btn"
              onClick={() =>
                onChange({
                  ...slide,
                  soal: [
                    ...slide.soal,
                    {
                      teks: '',
                      opsi: ['Opsi A', 'Opsi B', 'Opsi C', 'Opsi D'],
                      kunci: 0,
                      pembahasan: '',
                      detik: 30,
                    },
                  ],
                })
              }
            >
              <Plus size={18} aria-hidden="true" />
              Tambah Soal
            </button>
          </div>
          {slide.soal.map((soal, si) => (
            <div key={si} className="ed-item-card">
              <div className="ed-subbox-head">
                <span className="ed-label-sm">Soal {si + 1}</span>
                <div className="ed-inline-btns">
                  <label className="ed-inline-num">
                    Timer (dtk):
                    <input
                      type="number"
                      min={5}
                      max={180}
                      className="ed-input-xs t-num"
                      value={soal.detik ?? 30}
                      onChange={(e) => {
                        const baru = [...slide.soal];
                        baru[si] = {
                          ...soal,
                          detik: Math.max(5, Number(e.target.value) || 30),
                        };
                        onChange({...slide, soal: baru});
                      }}
                    />
                  </label>
                  {slide.soal.length > 1 && (
                    <button
                      type="button"
                      className="ed-icon-del"
                      aria-label={`Hapus soal ${si + 1}`}
                      onClick={() =>
                        onChange({
                          ...slide,
                          soal: slide.soal.filter((_, i) => i !== si),
                        })
                      }
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <input
                type="text"
                className="ed-input"
                placeholder="Pertanyaan soal..."
                value={soal.teks}
                onChange={(e) => {
                  const baru = [...slide.soal];
                  baru[si] = {...soal, teks: e.target.value};
                  onChange({...slide, soal: baru});
                }}
              />

              <div className="ed-opsi-grid">
                {soal.opsi.map((op, oi) => (
                  <div key={oi} className="ed-opsi-row">
                    <button
                      type="button"
                      className="ed-kunci-btn"
                      data-active={soal.kunci === oi ? 'true' : 'false'}
                      title="Tandai sebagai kunci jawaban"
                      onClick={() => {
                        const baru = [...slide.soal];
                        baru[si] = {...soal, kunci: oi};
                        onChange({...slide, soal: baru});
                      }}
                    >
                      {'ABCD'[oi]}
                    </button>
                    <input
                      type="text"
                      className="ed-input"
                      placeholder={`Opsi ${'ABCD'[oi]}`}
                      value={op}
                      onChange={(e) => {
                        const baru = [...slide.soal];
                        const opsiBaru = [...soal.opsi];
                        opsiBaru[oi] = e.target.value;
                        baru[si] = {...soal, opsi: opsiBaru};
                        onChange({...slide, soal: baru});
                      }}
                    />
                  </div>
                ))}
              </div>

              <input
                type="text"
                className="ed-input"
                placeholder="Pembahasan wajib (tampil saat fase buka)"
                value={soal.pembahasan}
                onChange={(e) => {
                  const baru = [...slide.soal];
                  baru[si] = {...soal, pembahasan: e.target.value};
                  onChange({...slide, soal: baru});
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* 9. JODOHKAN */}
      {slide.tipe === 'jodohkan' && (
        <div className="ed-subbox">
          <div className="ed-subbox-head">
            <span className="ed-label">Papan Jodohkan ({slide.papan.length})</span>
            <button
              type="button"
              className="ed-mini-btn"
              onClick={() =>
                onChange({
                  ...slide,
                  papan: [
                    ...slide.papan,
                    [
                      {kiri: 'Kiri 1', kanan: 'Kanan 1'},
                      {kiri: 'Kiri 2', kanan: 'Kanan 2'},
                      {kiri: 'Kiri 3', kanan: 'Kanan 3'},
                    ],
                  ],
                })
              }
            >
              <Plus size={18} aria-hidden="true" />
              Tambah Papan
            </button>
          </div>
          {slide.papan.map((papan, pi) => (
            <div key={pi} className="ed-item-card">
              <div className="ed-subbox-head">
                <span className="ed-label-sm">
                  Papan {pi + 1} ({papan.length} pasang)
                </span>
                <div className="ed-inline-btns">
                  <button
                    type="button"
                    className="ed-mini-btn"
                    disabled={papan.length >= 6}
                    onClick={() => {
                      const baru = [...slide.papan];
                      baru[pi] = [...papan, {kiri: '', kanan: ''}];
                      onChange({...slide, papan: baru});
                    }}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Pasangan
                  </button>
                  {slide.papan.length > 1 && (
                    <button
                      type="button"
                      className="ed-icon-del"
                      aria-label={`Hapus papan ${pi + 1}`}
                      onClick={() =>
                        onChange({
                          ...slide,
                          papan: slide.papan.filter((_, i) => i !== pi),
                        })
                      }
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              {papan.map((pair, pai) => (
                <div key={pai} className="ed-row-2">
                  <input
                    type="text"
                    className="ed-input"
                    placeholder="Kolom kiri"
                    value={pair.kiri}
                    onChange={(e) => {
                      const baru = [...slide.papan];
                      const pBaru = [...papan];
                      pBaru[pai] = {...pair, kiri: e.target.value};
                      baru[pi] = pBaru;
                      onChange({...slide, papan: baru});
                    }}
                  />
                  <input
                    type="text"
                    className="ed-input"
                    placeholder="Kolom kanan"
                    value={pair.kanan}
                    onChange={(e) => {
                      const baru = [...slide.papan];
                      const pBaru = [...papan];
                      pBaru[pai] = {...pair, kanan: e.target.value};
                      baru[pi] = pBaru;
                      onChange({...slide, papan: baru});
                    }}
                  />
                  {papan.length > 3 && (
                    <button
                      type="button"
                      className="ed-icon-del"
                      aria-label={`Hapus pasangan ${pai + 1}`}
                      onClick={() => {
                        const baru = [...slide.papan];
                        baru[pi] = papan.filter((_, i) => i !== pai);
                        onChange({...slide, papan: baru});
                      }}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* 10. SUSUN LINIMASA */}
      {slide.tipe === 'susun_linimasa' && (
        <div className="ed-subbox">
          <div className="ed-subbox-head">
            <span className="ed-label">Papan Susun Linimasa ({slide.papan.length})</span>
            <button
              type="button"
              className="ed-mini-btn"
              onClick={() =>
                onChange({
                  ...slide,
                  papan: [
                    ...slide.papan,
                    [
                      {urutan: 1, label: 'Tanggal 1', keterangan: 'Peristiwa 1'},
                      {urutan: 2, label: 'Tanggal 2', keterangan: 'Peristiwa 2'},
                      {urutan: 3, label: 'Tanggal 3', keterangan: 'Peristiwa 3'},
                    ],
                  ],
                })
              }
            >
              <Plus size={18} aria-hidden="true" />
              Tambah Papan
            </button>
          </div>
          {slide.papan.map((papan, pi) => (
            <div key={pi} className="ed-item-card">
              <div className="ed-subbox-head">
                <span className="ed-label-sm">
                  Papan {pi + 1} ({papan.length} peristiwa urut kronologis)
                </span>
                <div className="ed-inline-btns">
                  <button
                    type="button"
                    className="ed-mini-btn"
                    disabled={papan.length >= 6}
                    onClick={() => {
                      const baru = [...slide.papan];
                      baru[pi] = [
                        ...papan,
                        {urutan: papan.length + 1, label: '', keterangan: ''},
                      ];
                      onChange({...slide, papan: baru});
                    }}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Peristiwa
                  </button>
                  {slide.papan.length > 1 && (
                    <button
                      type="button"
                      className="ed-icon-del"
                      aria-label={`Hapus papan linimasa ${pi + 1}`}
                      onClick={() =>
                        onChange({
                          ...slide,
                          papan: slide.papan.filter((_, i) => i !== pi),
                        })
                      }
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              {papan.map((ev, ei) => (
                <div key={ei} className="ed-row-2">
                  <input
                    type="text"
                    className="ed-input"
                    placeholder={`Tanggal urutan #${ei + 1}`}
                    value={ev.label}
                    onChange={(e) => {
                      const baru = [...slide.papan];
                      const pBaru = [...papan];
                      pBaru[ei] = {...ev, urutan: ei + 1, label: e.target.value};
                      baru[pi] = pBaru;
                      onChange({...slide, papan: baru});
                    }}
                  />
                  <input
                    type="text"
                    className="ed-input"
                    placeholder="Nama peristiwa (tampil di kartu)"
                    value={ev.keterangan}
                    onChange={(e) => {
                      const baru = [...slide.papan];
                      const pBaru = [...papan];
                      pBaru[ei] = {
                        ...ev,
                        urutan: ei + 1,
                        keterangan: e.target.value,
                      };
                      baru[pi] = pBaru;
                      onChange({...slide, papan: baru});
                    }}
                  />
                  {papan.length > 3 && (
                    <button
                      type="button"
                      className="ed-icon-del"
                      aria-label={`Hapus peristiwa ${ei + 1}`}
                      onClick={() => {
                        const baru = [...slide.papan];
                        baru[pi] = papan
                          .filter((_, i) => i !== ei)
                          .map((x, idx) => ({...x, urutan: idx + 1}));
                        onChange({...slide, papan: baru});
                      }}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* 10B. PILAH KATEGORI (SORTIR KARTU) */}
      {slide.tipe === 'sortir_kategori' && (
        <>
          <label className="ed-field">
            <span className="ed-label">Instruksi Singkat (opsional)</span>
            <input
              type="text"
              className="ed-input"
              value={slide.subjudul ?? ''}
              placeholder="Mis. Kelompokkan contoh perilaku sesuai normanya"
              onChange={(e) =>
                onChange({...slide, subjudul: e.target.value || undefined})
              }
            />
          </label>

          <div className="ed-subbox">
            <div className="ed-subbox-head">
              <span className="ed-label">
                Papan Pilah Kategori ({slide.papan.length})
              </span>
              <button
                type="button"
                className="ed-mini-btn"
                data-testid="btn-tambah-papan-sortir"
                onClick={() =>
                  onChange({
                    ...slide,
                    papan: [
                      ...slide.papan,
                      {
                        kategori: ['Kategori 1', 'Kategori 2'],
                        kartu: [
                          {teks: 'Kartu A', kategoriIndeks: 0},
                          {teks: 'Kartu B', kategoriIndeks: 1},
                          {teks: 'Kartu C', kategoriIndeks: 0},
                          {teks: 'Kartu D', kategoriIndeks: 1},
                        ],
                      },
                    ],
                  })
                }
              >
                <Plus size={18} aria-hidden="true" />
                Tambah Papan
              </button>
            </div>

            {slide.papan.map((papan, pi) => (
              <div key={pi} className="ed-item-card">
                <div className="ed-subbox-head">
                  <span className="ed-label-sm">
                    Papan {pi + 1} · {papan.kategori.length} kategori ·{' '}
                    {papan.kartu.length} kartu
                  </span>
                  <div className="ed-inline-btns">
                    <button
                      type="button"
                      className="ed-mini-btn"
                      disabled={papan.kategori.length >= 3}
                      onClick={() => {
                        const baru = [...slide.papan];
                        baru[pi] = {
                          ...papan,
                          kategori: [
                            ...papan.kategori,
                            `Kategori ${papan.kategori.length + 1}`,
                          ],
                        };
                        onChange({...slide, papan: baru});
                      }}
                    >
                      <Plus size={16} aria-hidden="true" />
                      Kategori
                    </button>
                    <button
                      type="button"
                      className="ed-mini-btn"
                      disabled={papan.kartu.length >= 9}
                      onClick={() => {
                        const baru = [...slide.papan];
                        baru[pi] = {
                          ...papan,
                          kartu: [
                            ...papan.kartu,
                            {
                              teks: '',
                              kategoriIndeks:
                                papan.kartu.length % papan.kategori.length,
                            },
                          ],
                        };
                        onChange({...slide, papan: baru});
                      }}
                    >
                      <Plus size={16} aria-hidden="true" />
                      Kartu
                    </button>
                    {slide.papan.length > 1 && (
                      <button
                        type="button"
                        className="ed-icon-del"
                        aria-label={`Hapus papan sortir ${pi + 1}`}
                        onClick={() =>
                          onChange({
                            ...slide,
                            papan: slide.papan.filter((_, i) => i !== pi),
                          })
                        }
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Daftar Kategori */}
                <div className="ed-sortir-kat-list">
                  {papan.kategori.map((kat, ki) => (
                    <div key={ki} className="ed-sortir-kat-row">
                      <span className="ed-sortir-kat-badge t-num">K{ki + 1}</span>
                      <input
                        type="text"
                        className="ed-input"
                        placeholder={`Nama Kategori ${ki + 1}`}
                        value={kat}
                        onChange={(e) => {
                          const baru = [...slide.papan];
                          const katBaru = [...papan.kategori];
                          katBaru[ki] = e.target.value;
                          baru[pi] = {...papan, kategori: katBaru};
                          onChange({...slide, papan: baru});
                        }}
                      />
                      {papan.kategori.length > 2 && (
                        <button
                          type="button"
                          className="ed-icon-del"
                          aria-label={`Hapus kategori ${ki + 1}`}
                          onClick={() => {
                            const katSisa = papan.kategori.filter(
                              (_, i) => i !== ki,
                            );
                            const kartuRapih = papan.kartu.map((k) => ({
                              ...k,
                              kategoriIndeks:
                                k.kategoriIndeks === ki
                                  ? 0
                                  : k.kategoriIndeks > ki
                                    ? k.kategoriIndeks - 1
                                    : k.kategoriIndeks,
                            }));
                            const baru = [...slide.papan];
                            baru[pi] = {
                              kategori: katSisa,
                              kartu: kartuRapih,
                            };
                            onChange({...slide, papan: baru});
                          }}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Daftar Kartu */}
                <div className="ed-sortir-card-list">
                  {papan.kartu.map((kartu, ki) => (
                    <div key={ki} className="ed-row-2">
                      <input
                        type="text"
                        className="ed-input"
                        placeholder={`Teks kartu ${ki + 1}`}
                        value={kartu.teks}
                        onChange={(e) => {
                          const baru = [...slide.papan];
                          const kartuBaru = [...papan.kartu];
                          kartuBaru[ki] = {...kartu, teks: e.target.value};
                          baru[pi] = {...papan, kartu: kartuBaru};
                          onChange({...slide, papan: baru});
                        }}
                      />
                      <select
                        className="ed-input"
                        aria-label={`Kategori tujuan kartu ${ki + 1}`}
                        value={kartu.kategoriIndeks}
                        onChange={(e) => {
                          const baru = [...slide.papan];
                          const kartuBaru = [...papan.kartu];
                          kartuBaru[ki] = {
                            ...kartu,
                            kategoriIndeks: Number(e.target.value),
                          };
                          baru[pi] = {...papan, kartu: kartuBaru};
                          onChange({...slide, papan: baru});
                        }}
                      >
                        {papan.kategori.map((namaKat, kIdx) => (
                          <option key={kIdx} value={kIdx}>
                            {namaKat || `Kategori ${kIdx + 1}`}
                          </option>
                        ))}
                      </select>
                      {papan.kartu.length > 3 && (
                        <button
                          type="button"
                          className="ed-icon-del"
                          aria-label={`Hapus kartu sortir ${ki + 1}`}
                          onClick={() => {
                            const baru = [...slide.papan];
                            baru[pi] = {
                              ...papan,
                              kartu: papan.kartu.filter((_, i) => i !== ki),
                            };
                            onChange({...slide, papan: baru});
                          }}
                        >
                          <Trash2 size={18} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* 11. PODIUM */}
      {slide.tipe === 'podium' && (
        <div className="ed-subbox">
          <p className="ed-hint">
            Slide Podium otomatis menampilkan peringkat juara, penentuan seri, konfeti, serta 3 penghargaan (Streak Terpanjang, Bangkit Paling Hebat, Perebut Ulung) berdasarkan skor kumulatif dari seluruh slide game di pertemuan ini.
          </p>
        </div>
      )}

      {/* 12. KESIMPULAN */}
      {slide.tipe === 'kesimpulan' && (
        <>
          <label className="ed-field">
            <span className="ed-label">Poin Kesimpulan (satu baris = satu poin)</span>
            <textarea
              className="ed-textarea"
              rows={4}
              value={slide.poin.join('\n')}
              onChange={(e) =>
                onChange({...slide, poin: e.target.value.split('\n')})
              }
            />
          </label>
          <label className="ed-field">
            <span className="ed-label">Pertanyaan Refleksi (opsional)</span>
            <input
              type="text"
              className="ed-input"
              value={slide.refleksi ?? ''}
              onChange={(e) =>
                onChange({...slide, refleksi: e.target.value || undefined})
              }
            />
          </label>
        </>
      )}
    </div>
  );
}
