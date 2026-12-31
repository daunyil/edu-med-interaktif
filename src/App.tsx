import {useCallback, useEffect, useState} from 'react';
import {aturBisu, hentikanSemuaSuara, mainkanSuara} from './audio/sfx';
import {
  buatDekBawaanTunggal,
  duplikatDek,
  hapusDek,
  muatSemuaDek,
  simpanDek,
  ubahMetadataDek,
  type PatchMetadataDek,
} from './data/deckStore';
import type {Pertemuan} from './data/types';
import {SlidePlayer} from './slides/SlidePlayer';
import {HalamanGaleri, type ModeTayangDek} from './ui/HalamanGaleri';
import {HalamanUjiPid} from './ui/HalamanUjiPid';
import {StageCanvas, type TemaPanggung} from './ui/StageCanvas';

type HalamanAktif = 'galeri' | 'slide' | 'uji_pid';

export default function App() {
  const [halaman, setHalaman] = useState<HalamanAktif>('galeri');
  const [halamanSebelumUji, setHalamanSebelumUji] =
    useState<HalamanAktif>('galeri');
  const [daftarDek, setDaftarDek] = useState<Pertemuan[]>(() => [
    buatDekBawaanTunggal(),
  ]);
  const [peringatanStorage, setPeringatanStorage] = useState<string | null>(
    null,
  );
  const [dekAktif, setDekAktif] = useState<Pertemuan>(() =>
    buatDekBawaanTunggal(),
  );
  const [modeTayang, setModeTayang] = useState<ModeTayangDek>('pembelajaran');

  const [temaSlide, setTemaSlide] = useState<TemaPanggung>('materi');
  const [temaUjiPid, setTemaUjiPid] = useState<TemaPanggung>('materi');
  const [bisu, setBisu] = useState(false);
  const [kurangiGerak, setKurangiGerak] = useState(false);

  useEffect(() => {
    let aktif = true;
    void (async () => {
      const hasil = await muatSemuaDek();
      if (!aktif) {
        return;
      }
      if (hasil.ok) {
        setDaftarDek(hasil.data);
        setPeringatanStorage(null);
      } else {
        setPeringatanStorage(`${hasil.pesan} ${hasil.saran}`);
      }
    })();
    return () => {
      aktif = false;
    };
  }, []);

  const handleToggleBisu = useCallback(() => {
    setBisu((prev) => {
      const nilaiBaru = !prev;
      aturBisu(nilaiBaru);
      if (!nilaiBaru) {
        mainkanSuara('klik');
      }
      return nilaiBaru;
    });
  }, []);

  const handleToggleKurangiGerak = useCallback(() => {
    mainkanSuara('klik');
    setKurangiGerak((prev) => !prev);
  }, []);

  const upsertDekDiState = useCallback((dek: Pertemuan) => {
    setDaftarDek((prev) => {
      const ada = prev.some((item) => item.id === dek.id);
      if (ada) {
        return prev.map((item) => (item.id === dek.id ? dek : item));
      }
      return [...prev, dek];
    });
  }, []);

  const handleMulaiDek = useCallback(
    (dek: Pertemuan, mode: ModeTayangDek) => {
      hentikanSemuaSuara();
      setDekAktif(dek);
      setModeTayang(mode);
      setTemaSlide('materi');
      setHalaman('slide');
    },
    [],
  );

  const handleDuplikatDek = useCallback(
    async (id: string) => {
      const hasil = await duplikatDek(id);
      if (hasil.ok) {
        upsertDekDiState(hasil.data);
        setPeringatanStorage(null);
      } else {
        const sumber = daftarDek.find((d) => d.id === id);
        if (sumber) {
          const {buatSalinanDek} = await import('./data/deckStore');
          upsertDekDiState(buatSalinanDek(sumber));
        }
        setPeringatanStorage(`${hasil.pesan} ${hasil.saran}`);
      }
    },
    [daftarDek, upsertDekDiState],
  );

  const handleHapusDek = useCallback(async (id: string) => {
    setDaftarDek((prev) => prev.filter((item) => item.id !== id));
    const hasil = await hapusDek(id);
    if (!hasil.ok) {
      setPeringatanStorage(`${hasil.pesan} ${hasil.saran}`);
    } else {
      setPeringatanStorage(null);
    }
  }, []);

  const handleUbahMetadataDek = useCallback(
    async (
      id: string,
      patch: PatchMetadataDek,
    ): Promise<{ok: boolean; pesan?: string}> => {
      const hasil = await ubahMetadataDek(id, patch);
      if (hasil.ok) {
        upsertDekDiState(hasil.data);
        setPeringatanStorage(null);
        return {ok: true};
      }
      // Jika gagal karena pembatasan IndexedDB, tetap perbarui tampilan sesi bila metadata valid
      if (hasil.bisaEkspor) {
        const target = daftarDek.find((d) => d.id === id);
        if (target) {
          upsertDekDiState({
            ...target,
            judul: patch.judul.trim(),
            mapel: patch.mapel.trim(),
            kelas: patch.kelas,
            semester: patch.semester,
            bab: patch.bab,
            pertemuan: patch.pertemuan,
            tp: patch.tp.trim(),
          });
        }
        setPeringatanStorage(`${hasil.pesan} ${hasil.saran}`);
        return {ok: true};
      }
      return {ok: false, pesan: `${hasil.pesan} ${hasil.saran}`};
    },
    [daftarDek, upsertDekDiState],
  );

  const handleSimpanDekImpor = useCallback(
    async (dek: Pertemuan) => {
      upsertDekDiState(dek);
      const hasil = await simpanDek(dek);
      if (!hasil.ok) {
        setPeringatanStorage(`${hasil.pesan} ${hasil.saran}`);
      } else {
        setPeringatanStorage(null);
      }
    },
    [upsertDekDiState],
  );

  const handlePulihkanDekBawaan = useCallback(async () => {
    const bawaan = buatDekBawaanTunggal();
    await handleSimpanDekImpor(bawaan);
  }, [handleSimpanDekImpor]);

  const handleBukaUjiPid = useCallback((asal: HalamanAktif) => {
    hentikanSemuaSuara();
    setHalamanSebelumUji(asal);
    setHalaman('uji_pid');
  }, []);

  const temaAktif: TemaPanggung =
    halaman === 'slide'
      ? temaSlide
      : halaman === 'uji_pid'
        ? temaUjiPid
        : 'materi';

  return (
    <StageCanvas tema={temaAktif} kurangiGerak={kurangiGerak}>
      {halaman === 'galeri' && (
        <HalamanGaleri
          daftarDek={daftarDek}
          peringatanStorage={peringatanStorage}
          onMulaiDek={handleMulaiDek}
          onDuplikatDek={handleDuplikatDek}
          onHapusDek={handleHapusDek}
          onUbahMetadataDek={handleUbahMetadataDek}
          onSimpanDekImpor={handleSimpanDekImpor}
          onPulihkanDekBawaan={handlePulihkanDekBawaan}
          onBukaUjiPid={() => handleBukaUjiPid('galeri')}
        />
      )}

      {halaman === 'slide' && (
        <SlidePlayer
          key={`${dekAktif.id}-${modeTayang}`}
          pertemuan={dekAktif}
          modeTayangAwal={modeTayang}
          bisu={bisu}
          onToggleBisu={handleToggleBisu}
          kurangiGerak={kurangiGerak}
          onToggleKurangiGerak={handleToggleKurangiGerak}
          onBukaUjiPid={() => handleBukaUjiPid('slide')}
          onKembaliKeGaleri={() => {
            hentikanSemuaSuara();
            setHalaman('galeri');
          }}
          onTemaBerubah={setTemaSlide}
        />
      )}

      {halaman === 'uji_pid' && (
        <HalamanUjiPid
          tema={temaUjiPid}
          onGantiTema={() =>
            setTemaUjiPid((prev) => (prev === 'materi' ? 'arena' : 'materi'))
          }
          bisu={bisu}
          onToggleBisu={handleToggleBisu}
          kurangiGerak={kurangiGerak}
          onToggleKurangiGerak={handleToggleKurangiGerak}
          onKembaliKeSlide={() => setHalaman(halamanSebelumUji)}
        />
      )}
    </StageCanvas>
  );
}
