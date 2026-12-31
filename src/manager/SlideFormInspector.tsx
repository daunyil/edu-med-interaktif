import {ImagePlus, Plus, Trash2} from 'lucide-react';
import type {ChangeEvent} from 'react';
import {buatIdUnik} from '../data/pertemuanValidation';
import type {Slide} from '../data/types';

interface SlideFormInspectorProps {
  slide: Slide;
  onChange: (slideBaru: Slide) => void;
}

function hitungKata(teks: string): number {
  return teks.trim().split(/\s+/).filter(Boolean).length;
}

function bacaFileKeDataUrl(
  file: File,
  onDone: (dataUrl: string) => void,
): void {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      onDone(reader.result);
    }
  };
  reader.readAsDataURL(file);
}

export function SlideFormInspector({slide, onChange}: SlideFormInspectorProps) {
  const handleUploadGambar = (
    e: ChangeEvent<HTMLInputElement>,
    target: 'materi' | 'media',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }
    const jenis: 'gambar' | 'video' = file.type.startsWith('video/')
      ? 'video'
      : 'gambar';
    bacaFileKeDataUrl(file, (dataUrl) => {
      if (target === 'materi' && slide.tipe === 'materi') {
        onChange({
          ...slide,
          gambar: {
            jenis: 'gambar',
            data: dataUrl,
            alt: slide.gambar?.alt || slide.judul,
          },
        });
      } else if (target === 'media' && slide.tipe === 'media') {
        onChange({
          ...slide,
          media: {
            jenis,
            data: dataUrl,
            alt: slide.media.alt || slide.judul,
          },
        });
      }
    });
  };

  return (
    <div className="ed-form-stack">
      <label className="ed-field">
        <span className="ed-label">Judul Slide</span>
        <input
          type="text"
          className="ed-input"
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
          <label className="ed-field">
            <span className="ed-label-row">
              <span className="ed-label">Isi Materi Singkat</span>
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
              value={slide.isi}
              onChange={(e) => onChange({...slide, isi: e.target.value})}
            />
          </label>

          <div className="ed-subbox">
            <div className="ed-subbox-head">
              <span className="ed-label">Ilustrasi Pendamping (opsional)</span>
              <div className="ed-inline-btns">
                <label className="ed-mini-btn">
                  <ImagePlus size={20} strokeWidth={2.5} aria-hidden="true" />
                  Pilih Gambar
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleUploadGambar(e, 'materi')}
                  />
                </label>
                {slide.gambar && (
                  <button
                    type="button"
                    className="ed-mini-btn is-danger"
                    onClick={() => {
                      const {gambar: _g, ...tanpaGambar} = slide;
                      onChange(tanpaGambar);
                    }}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                    Hapus Gambar
                  </button>
                )}
              </div>
            </div>
            {slide.gambar ? (
              <div className="ed-media-preview-row">
                <img
                  src={slide.gambar.data}
                  alt={slide.gambar.alt}
                  className="ed-media-thumb"
                />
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
            ) : (
              <p className="ed-hint">
                Tanpa gambar: teks tampil fokus 56 px selebar layar. Dengan gambar: tata letak 2 kolom (5:7).
              </p>
            )}
          </div>
        </>
      )}

      {/* 3. MEDIA */}
      {slide.tipe === 'media' && (
        <div className="ed-subbox">
          <div className="ed-subbox-head">
            <span className="ed-label">Berkas Gambar / Video Offline</span>
            <label className="ed-mini-btn">
              <ImagePlus size={20} strokeWidth={2.5} aria-hidden="true" />
              Unggah Gambar / Video
              <input
                type="file"
                accept="image/*,video/*"
                className="sr-only"
                onChange={(e) => handleUploadGambar(e, 'media')}
              />
            </label>
          </div>
          {slide.media.data ? (
            <div className="ed-media-preview-row">
              {slide.media.jenis === 'gambar' ? (
                <img
                  src={slide.media.data}
                  alt={slide.media.alt}
                  className="ed-media-thumb"
                />
              ) : (
                <span className="ed-hint">Video offline siap ditayangkan</span>
              )}
            </div>
          ) : (
            <p className="ed-hint">Belum ada gambar/video dipilih.</p>
          )}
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
