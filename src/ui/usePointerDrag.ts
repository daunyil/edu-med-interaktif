import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {isPointInsideRect} from './dragState';
import {useStageScale} from './StageCanvas';
import {clientDeltaToStageDelta} from './stageScale';

export interface PointerDragAktif<TItem, TTarget> {
  item: TItem;
  dx: number;
  dy: number;
  bergerak: boolean;
  targetHover: TTarget | null;
}

export interface OpsiPointerDrag<TItem, TTarget> {
  /** Ambang gerak (piksel layar) agar sentuhan dianggap menyeret, bukan ketuk. */
  ambangGerakPx?: number;
  /** Toleransi tambahan di sekitar batas target drop untuk jari di PID. */
  toleransiDropPx?: number;
  /** Mencari target drop yang berada di bawah koordinat pointer. */
  cariTarget: (
    item: TItem,
    clientX: number,
    clientY: number,
    toleransiPx: number,
  ) => TTarget | null;
  onMulai?: (item: TItem) => void;
  onGeser?: (dx: number, dy: number, item: TItem) => void;
  onKetuk?: (item: TItem, target: TTarget | null) => void;
  onLepas?: (
    item: TItem,
    target: TTarget | null,
    jarakLayarPx: number,
  ) => void;
  onBatal?: (item: TItem) => void;
}

interface SesiSeretInternal<TItem, TTarget> {
  pointerId: number;
  item: TItem;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  bergerak: boolean;
  targetHover: TTarget | null;
}

/**
 * Menguji apakah titik pointer berada di dalam elemen dengan toleransi sentuh PID.
 */
export function titikDiDalamElemen(
  el: HTMLElement | null,
  clientX: number,
  clientY: number,
  toleransiPx = 14,
): boolean {
  if (!el) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return isPointInsideRect(clientX, clientY, {
    left: rect.left - toleransiPx,
    right: rect.right + toleransiPx,
    top: rect.top - toleransiPx,
    bottom: rect.bottom + toleransiPx,
  });
}

/**
 * Mencari kunci target pertama pada peta elemen yang disentuh koordinat pointer.
 */
export function cariTargetDalamPetaElemen<K>(
  peta: ReadonlyMap<K, HTMLElement>,
  clientX: number,
  clientY: number,
  toleransiPx = 14,
  terima?: (kunci: K) => boolean,
): K | null {
  for (const [kunci, el] of peta.entries()) {
    if (terima && !terima(kunci)) {
      continue;
    }
    if (titikDiDalamElemen(el, clientX, clientY, toleransiPx)) {
      return kunci;
    }
  }
  return null;
}

/**
 * Gaya transformasi kartu yang mengikuti pointer (hanya transform, lancar di PID).
 * Default memakai translate3d murni (tanpa scale-jump) agar seragam dengan Uji PID.
 */
export function gayaTransformSeret(
  dx: number,
  dy: number,
  perbesar = false,
): CSSProperties {
  return {
    transform: `translate3d(${dx}px, ${dy}px, 0)${perbesar ? ' scale(1.03)' : ''}`,
    zIndex: 30,
  };
}

/**
 * Hook Pointer Events bersama untuk seret-lepas ramah layar sentuh PID
 * sekaligus membedakan ketukan singkat untuk interaksi ketuk-lalu-ketuk.
 * Elemen yang memakai hook ini wajib mengatur `touch-action: none` di CSS.
 */
export function usePointerDrag<TItem, TTarget>(
  opsi: OpsiPointerDrag<TItem, TTarget>,
) {
  const {scale} = useStageScale();
  const [seretAktif, setSeretAktif] = useState<PointerDragAktif<
    TItem,
    TTarget
  > | null>(null);
  const sesiRef = useRef<SesiSeretInternal<TItem, TTarget> | null>(null);
  const opsiRef = useRef(opsi);
  opsiRef.current = opsi;

  const mulaiSeret = useCallback(
    (item: TItem, event: ReactPointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      const baru: SesiSeretInternal<TItem, TTarget> = {
        pointerId: event.pointerId,
        item,
        startX: event.clientX,
        startY: event.clientY,
        dx: 0,
        dy: 0,
        bergerak: false,
        targetHover: null,
      };
      sesiRef.current = baru;
      setSeretAktif({
        item,
        dx: 0,
        dy: 0,
        bergerak: false,
        targetHover: null,
      });
      opsiRef.current.onMulai?.(item);
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const sesi = sesiRef.current;
      if (!sesi || sesi.pointerId !== event.pointerId) {
        return;
      }

      const ambang = opsiRef.current.ambangGerakPx ?? 14;
      const toleransi = opsiRef.current.toleransiDropPx ?? 14;
      const rawDx = event.clientX - sesi.startX;
      const rawDy = event.clientY - sesi.startY;
      const delta = clientDeltaToStageDelta(rawDx, rawDy, scale);
      const bergerak = sesi.bergerak || Math.hypot(rawDx, rawDy) > ambang;
      const targetHover = bergerak
        ? opsiRef.current.cariTarget(
            sesi.item,
            event.clientX,
            event.clientY,
            toleransi,
          )
        : null;

      const lanjut: SesiSeretInternal<TItem, TTarget> = {
        ...sesi,
        dx: delta.x,
        dy: delta.y,
        bergerak,
        targetHover,
      };
      sesiRef.current = lanjut;
      setSeretAktif({
        item: lanjut.item,
        dx: lanjut.dx,
        dy: lanjut.dy,
        bergerak: lanjut.bergerak,
        targetHover: lanjut.targetHover,
      });
      opsiRef.current.onGeser?.(delta.x, delta.y, lanjut.item);
    },
    [scale],
  );

  const onPointerUp = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const sesi = sesiRef.current;
    if (!sesi || sesi.pointerId !== event.pointerId) {
      return;
    }
    sesiRef.current = null;
    setSeretAktif(null);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const toleransi = opsiRef.current.toleransiDropPx ?? 14;
    const jarakLayarPx = Math.hypot(
      event.clientX - sesi.startX,
      event.clientY - sesi.startY,
    );
    const target = opsiRef.current.cariTarget(
      sesi.item,
      event.clientX,
      event.clientY,
      toleransi,
    );

    if (sesi.bergerak) {
      opsiRef.current.onLepas?.(sesi.item, target, jarakLayarPx);
      return;
    }

    opsiRef.current.onKetuk?.(sesi.item, target);
  }, []);

  const onPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const sesi = sesiRef.current;
      if (!sesi || sesi.pointerId !== event.pointerId) {
        return;
      }
      sesiRef.current = null;
      setSeretAktif(null);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      opsiRef.current.onBatal?.(sesi.item);
    },
    [],
  );

  return {
    seretAktif,
    sesiSeretRef: sesiRef,
    mulaiSeret,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
  };
}
