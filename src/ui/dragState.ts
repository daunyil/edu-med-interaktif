export interface RectBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export type DragStatus = 'siap' | 'dipilih' | 'diseret' | 'terpasang';

export interface DragTestState {
  status: DragStatus;
  sebelumSeret: 'siap' | 'dipilih';
  offsetX: number;
  offsetY: number;
  metode: 'belum' | 'seret' | 'ketuk';
  gagalSeret: number;
}

export type DragTestAction =
  | {type: 'MULAI_SERET'}
  | {type: 'GESER_SERET'; offsetX: number; offsetY: number}
  | {type: 'LEPAS_SERET'; kenaTarget: boolean; jarakPiksel: number}
  | {type: 'KETUK_KARTU'}
  | {type: 'KETUK_TARGET'}
  | {type: 'ULANG'};

export const TAP_MOVE_THRESHOLD_PX = 14;

export const INITIAL_DRAG_STATE: DragTestState = {
  status: 'siap',
  sebelumSeret: 'siap',
  offsetX: 0,
  offsetY: 0,
  metode: 'belum',
  gagalSeret: 0,
};

export function isPointInsideRect(x: number, y: number, rect: RectBounds): boolean {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

export function dragTestReducer(
  state: DragTestState,
  action: DragTestAction,
): DragTestState {
  switch (action.type) {
    case 'MULAI_SERET': {
      if (state.status === 'terpasang') {
        return state;
      }
      return {
        ...state,
        status: 'diseret',
        sebelumSeret: state.status === 'dipilih' ? 'dipilih' : 'siap',
        offsetX: 0,
        offsetY: 0,
      };
    }

    case 'GESER_SERET': {
      if (state.status !== 'diseret') {
        return state;
      }
      return {
        ...state,
        offsetX: action.offsetX,
        offsetY: action.offsetY,
      };
    }

    case 'LEPAS_SERET': {
      if (state.status !== 'diseret') {
        return state;
      }
      if (action.kenaTarget) {
        return {
          ...state,
          status: 'terpasang',
          sebelumSeret: 'siap',
          offsetX: 0,
          offsetY: 0,
          metode: 'seret',
        };
      }
      if (action.jarakPiksel <= TAP_MOVE_THRESHOLD_PX) {
        return {
          ...state,
          status: state.sebelumSeret === 'dipilih' ? 'siap' : 'dipilih',
          sebelumSeret: 'siap',
          offsetX: 0,
          offsetY: 0,
        };
      }
      return {
        ...state,
        status: 'siap',
        sebelumSeret: 'siap',
        offsetX: 0,
        offsetY: 0,
        gagalSeret: state.gagalSeret + 1,
      };
    }

    case 'KETUK_KARTU': {
      if (state.status === 'terpasang') {
        return state;
      }
      return {
        ...state,
        status: state.status === 'dipilih' ? 'siap' : 'dipilih',
        sebelumSeret: 'siap',
        offsetX: 0,
        offsetY: 0,
      };
    }

    case 'KETUK_TARGET': {
      if (state.status !== 'dipilih') {
        return state;
      }
      return {
        ...state,
        status: 'terpasang',
        sebelumSeret: 'siap',
        offsetX: 0,
        offsetY: 0,
        metode: 'ketuk',
      };
    }

    case 'ULANG':
      return INITIAL_DRAG_STATE;

    default:
      return state;
  }
}
