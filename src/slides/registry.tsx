import type {ReactElement} from 'react';
import type {Pertemuan, Slide} from '../data/types';
import type {TimState} from '../games/logic/teams';
import {JodohkanView} from '../games/views/JodohkanView';
import {KuisPgView} from '../games/views/KuisPgView';
import type {KontrolGuruArena} from '../games/views/SiapMainView';
import {SlidePodium} from '../games/views/SlidePodium';
import {SusunLinimasaView} from '../games/views/SusunLinimasaView';
import {SlideJudul} from './SlideJudul';
import {SlideKesimpulan} from './SlideKesimpulan';
import {SlideLinimasa} from './SlideLinimasa';
import {SlideMateri} from './SlideMateri';
import {SlideMedia} from './SlideMedia';

export interface OpsiRenderSlide {
  kontrolArena?: KontrolGuruArena;
  onStatusBermainBerubah?: (sedangBermain: boolean) => void;
  timSesi?: readonly TimState[];
  kurangiGerak?: boolean;
  onKeGamePertama?: () => void;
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
    case 'podium':
      return (
        <SlidePodium
          slide={slide}
          timSesi={opsi?.timSesi ?? []}
          kurangiGerak={opsi?.kurangiGerak ?? false}
          onKeGamePertama={opsi?.onKeGamePertama}
        />
      );
    case 'kesimpulan':
      return <SlideKesimpulan slide={slide} />;
    default: {
      const judulFallback =
        (slide as {judul?: string}).judul ?? 'Slide Tidak Dikenal';
      return (
        <article className="slide-materi" aria-label={judulFallback}>
          <h1 className="t-h1 t-h1-accent">{judulFallback}</h1>
          <p className="materi-body">
            Tipe slide ini belum dikenali oleh aplikasi.
          </p>
        </article>
      );
    }
  }
}
