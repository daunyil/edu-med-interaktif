import type {ReactElement} from 'react';
import type {Pertemuan, Slide} from '../data/types';
import {JodohkanView} from '../games/views/JodohkanView';
import {KuisPgView} from '../games/views/KuisPgView';
import type {KontrolGuruArena} from '../games/views/SiapMainView';
import {SusunLinimasaView} from '../games/views/SusunLinimasaView';
import {SlideJudul} from './SlideJudul';
import {SlideKesimpulan} from './SlideKesimpulan';
import {SlideLinimasa} from './SlideLinimasa';
import {SlideMateri} from './SlideMateri';
import {SlideMedia} from './SlideMedia';

export interface OpsiRenderSlide {
  kontrolArena?: KontrolGuruArena;
  onStatusBermainBerubah?: (sedangBermain: boolean) => void;
}

export function renderSlide(
  slide: Slide,
  pertemuan: Pertemuan,
  opsi?: OpsiRenderSlide,
): ReactElement {
  switch (slide.tipe) {
    case 'judul':
      return <SlideJudul slide={slide} pertemuan={pertemuan} />;
    case 'materi':
      return <SlideMateri slide={slide} />;
    case 'media':
      return <SlideMedia slide={slide} />;
    case 'linimasa':
      return <SlideLinimasa slide={slide} />;
    case 'kuis_pg':
      if (!opsi?.kontrolArena) {
        return (
          <article className="slide-materi" aria-label={slide.judul}>
            <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
            <p className="materi-body">Kontrol Mode Arena belum tersedia.</p>
          </article>
        );
      }
      return (
        <KuisPgView
          slide={slide}
          kontrol={opsi.kontrolArena}
          onStatusBermainBerubah={opsi.onStatusBermainBerubah}
        />
      );
    case 'jodohkan':
      if (!opsi?.kontrolArena) {
        return (
          <article className="slide-materi" aria-label={slide.judul}>
            <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
            <p className="materi-body">Kontrol Mode Arena belum tersedia.</p>
          </article>
        );
      }
      return (
        <JodohkanView
          slide={slide}
          kontrol={opsi.kontrolArena}
          onStatusBermainBerubah={opsi.onStatusBermainBerubah}
        />
      );
    case 'susun_linimasa':
      if (!opsi?.kontrolArena) {
        return (
          <article className="slide-materi" aria-label={slide.judul}>
            <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
            <p className="materi-body">Kontrol Mode Arena belum tersedia.</p>
          </article>
        );
      }
      return (
        <SusunLinimasaView
          slide={slide}
          kontrol={opsi.kontrolArena}
          onStatusBermainBerubah={opsi.onStatusBermainBerubah}
        />
      );
    case 'kesimpulan':
      return <SlideKesimpulan slide={slide} />;
    default:
      return (
        <article className="slide-materi" aria-label={slide.judul}>
          <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
          <p className="materi-body">
            Tipe slide ini akan diaktifkan pada tahap berikutnya.
          </p>
        </article>
      );
  }
}
