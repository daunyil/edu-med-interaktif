export type JenisSuara =
  | 'klik'
  | 'giliran'
  | 'tik'
  | 'benar'
  | 'salah'
  | 'streak'
  | 'juara';

export interface HasilSuara {
  dimainkan: boolean;
  alasan?: 'bisu' | 'tidak_didukung';
}

interface Nada {
  freq: number;
  durasi: number;
  jeda: number;
  gelombang: OscillatorType;
  volume: number;
}

const POLA_SUARA: Record<JenisSuara, Nada[]> = {
  klik: [{freq: 660, durasi: 0.06, jeda: 0, gelombang: 'triangle', volume: 0.14}],
  giliran: [
    {freq: 440, durasi: 0.1, jeda: 0, gelombang: 'triangle', volume: 0.14},
    {freq: 554.37, durasi: 0.1, jeda: 0.09, gelombang: 'triangle', volume: 0.14},
    {freq: 659.25, durasi: 0.16, jeda: 0.18, gelombang: 'triangle', volume: 0.16},
  ],
  tik: [
    {freq: 880, durasi: 0.05, jeda: 0, gelombang: 'square', volume: 0.08},
  ],
  benar: [
    {freq: 523.25, durasi: 0.11, jeda: 0, gelombang: 'triangle', volume: 0.15},
    {freq: 659.25, durasi: 0.11, jeda: 0.08, gelombang: 'triangle', volume: 0.15},
    {freq: 783.99, durasi: 0.12, jeda: 0.16, gelombang: 'triangle', volume: 0.16},
    {freq: 1046.5, durasi: 0.2, jeda: 0.24, gelombang: 'sine', volume: 0.16},
  ],
  salah: [
    {freq: 329.63, durasi: 0.14, jeda: 0, gelombang: 'sine', volume: 0.14},
    {freq: 246.94, durasi: 0.22, jeda: 0.12, gelombang: 'sine', volume: 0.12},
  ],
  streak: [
    {freq: 587.33, durasi: 0.08, jeda: 0, gelombang: 'triangle', volume: 0.14},
    {freq: 880, durasi: 0.09, jeda: 0.07, gelombang: 'triangle', volume: 0.15},
    {freq: 1174.66, durasi: 0.11, jeda: 0.14, gelombang: 'sine', volume: 0.16},
    {freq: 1567.98, durasi: 0.22, jeda: 0.21, gelombang: 'sine', volume: 0.15},
  ],
  juara: [
    {freq: 523.25, durasi: 0.12, jeda: 0, gelombang: 'triangle', volume: 0.16},
    {freq: 659.25, durasi: 0.12, jeda: 0.1, gelombang: 'triangle', volume: 0.16},
    {freq: 783.99, durasi: 0.14, jeda: 0.2, gelombang: 'triangle', volume: 0.17},
    {freq: 1046.5, durasi: 0.22, jeda: 0.32, gelombang: 'triangle', volume: 0.18},
    {freq: 783.99, durasi: 0.12, jeda: 0.56, gelombang: 'triangle', volume: 0.15},
    {freq: 1046.5, durasi: 0.48, jeda: 0.68, gelombang: 'sine', volume: 0.18},
    {freq: 1318.51, durasi: 0.48, jeda: 0.68, gelombang: 'sine', volume: 0.13},
    {freq: 1567.98, durasi: 0.48, jeda: 0.68, gelombang: 'sine', volume: 0.1},
  ],
};

let audioCtx: AudioContext | null = null;
let bisuAktif = false;
const osilatorAktif = new Set<OscillatorNode>();

function ambilAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext})
      .webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {
      // Diabaikan jika browser belum mengizinkan resume sebelum gestur pengguna
    });
  }
  return audioCtx;
}

export function aturBisu(bisu: boolean): void {
  bisuAktif = bisu;
  if (bisu) {
    hentikanSemuaSuara();
  }
}

export function apakahBisu(): boolean {
  return bisuAktif;
}

export function hentikanSemuaSuara(): void {
  osilatorAktif.forEach((osc) => {
    try {
      osc.stop();
      osc.disconnect();
    } catch {
      // Osilator sudah berhenti
    }
  });
  osilatorAktif.clear();
}

export function mainkanSuara(jenis: JenisSuara): HasilSuara {
  if (bisuAktif) {
    return {dimainkan: false, alasan: 'bisu'};
  }

  const ctx = ambilAudioContext();
  if (!ctx) {
    return {dimainkan: false, alasan: 'tidak_didukung'};
  }

  const daftarNada = POLA_SUARA[jenis];
  const sekarang = ctx.currentTime;

  for (const nada of daftarNada) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const mulai = sekarang + nada.jeda;
    const selesai = mulai + nada.durasi;

    osc.type = nada.gelombang;
    osc.frequency.setValueAtTime(nada.freq, mulai);

    gain.gain.setValueAtTime(0.0001, mulai);
    gain.gain.linearRampToValueAtTime(nada.volume, mulai + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, selesai);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osilatorAktif.add(osc);
    osc.onended = () => {
      osilatorAktif.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(mulai);
    osc.stop(selesai + 0.01);
  }

  return {dimainkan: true};
}
