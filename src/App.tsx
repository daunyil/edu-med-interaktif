import {useState} from 'react';
import {aturBisu, mainkanSuara} from './audio/sfx';
import bpupkiJson from './data/contoh/bpupki.json';
import type {Pertemuan} from './data/types';
import {SlidePlayer} from './slides/SlidePlayer';
import {HalamanUjiPid} from './ui/HalamanUjiPid';
import {StageCanvas, type TemaPanggung} from './ui/StageCanvas';

type HalamanAktif = 'slide' | 'uji_pid';

const PERTEMUAN_AWAL = bpupkiJson as Pertemuan;

export default function App() {
  const [halaman, setHalaman] = useState<HalamanAktif>('slide');
  const [temaSlide, setTemaSlide] = useState<TemaPanggung>('materi');
  const [temaUjiPid, setTemaUjiPid] = useState<TemaPanggung>('materi');
  const [bisu, setBisu] = useState(false);
  const [kurangiGerak, setKurangiGerak] = useState(false);

  const handleToggleBisu = () => {
    const nilaiBaru = !bisu;
    setBisu(nilaiBaru);
    aturBisu(nilaiBaru);
    if (!nilaiBaru) {
      mainkanSuara('klik');
    }
  };

  const handleToggleKurangiGerak = () => {
    mainkanSuara('klik');
    setKurangiGerak((prev) => !prev);
  };

  const temaAktif: TemaPanggung = halaman === 'slide' ? temaSlide : temaUjiPid;

  return (
    <StageCanvas tema={temaAktif} kurangiGerak={kurangiGerak}>
      {halaman === 'slide' ? (
        <SlidePlayer
          pertemuan={PERTEMUAN_AWAL}
          bisu={bisu}
          onToggleBisu={handleToggleBisu}
          kurangiGerak={kurangiGerak}
          onToggleKurangiGerak={handleToggleKurangiGerak}
          onBukaUjiPid={() => setHalaman('uji_pid')}
          onTemaBerubah={setTemaSlide}
        />
      ) : (
        <HalamanUjiPid
          tema={temaUjiPid}
          onGantiTema={() =>
            setTemaUjiPid((prev) => (prev === 'materi' ? 'arena' : 'materi'))
          }
          bisu={bisu}
          onToggleBisu={handleToggleBisu}
          kurangiGerak={kurangiGerak}
          onToggleKurangiGerak={handleToggleKurangiGerak}
          onKembaliKeSlide={() => setHalaman('slide')}
        />
      )}
    </StageCanvas>
  );
}
